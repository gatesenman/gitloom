import { spawn } from 'child_process'
import { constants, promises as fs } from 'fs'
import { tmpdir } from 'os'
import { delimiter, extname, isAbsolute, join, win32 } from 'path'
import { REVIEW_CLIS, type ReviewCliId, type ReviewCliProbe, type ReviewCliSettings, type ReviewInputPackage } from '../../shared/review'
import { parseVendorReport, REPORT_LIMIT, type ReviewAdapter } from './adapters'
import { reviewPrompt, setWorkspaceMode, writeReviewPackage, writeSnapshotText } from './package'

type Config = NonNullable<ReviewCliSettings[ReviewCliId]>
const ids = Object.keys(REVIEW_CLIS) as ReviewCliId[]
const windows = process.platform === 'win32'
const envValue = (name: string) => process.env[name] ?? process.env[Object.keys(process.env).find((k) => k.toUpperCase() === name) ?? '']
const authVariables: Record<ReviewCliId, string[]> = {
  claude: ['ANTHROPIC_API_KEY', 'CLAUDE_CODE_OAUTH_TOKEN'],
  codex: ['OPENAI_API_KEY', 'CODEX_API_KEY'],
  qodercli: ['QODER_PERSONAL_ACCESS_TOKEN'],
  zcode: []
}

export class CliFailure extends Error {
  constructor(message: string, readonly kind: 'timeout' | 'cancelled' | 'other', readonly rawOutput?: string) { super(message) }
}

export function buildCliCommand(id: ReviewCliId, prompt: string, config: Config = {}): { args: string[]; stdin: string } {
  const emptyMcp = '{"mcpServers":{}}'
  const noTools = ['--tools', '', '--strict-mcp-config', '--mcp-config', emptyMcp, '--setting-sources', '']
  const options: Record<ReviewCliId, string[]> = {
    claude: ['--print', '--output-format', 'json', '--permission-mode', 'plan', '--no-session-persistence', ...noTools, '--disable-slash-commands'],
    codex: ['--ask-for-approval', 'never', 'exec', '--sandbox', 'read-only', '--skip-git-repo-check', '--ignore-user-config',
      '--ignore-rules', '--ephemeral', '--json', '-c', 'web_search="disabled"', '-c', 'features.shell_tool=false', '-c', 'features.hooks=false', '-c', 'mcp_servers={}'],
    qodercli: ['--print', '--output-format', 'json', '--permission-mode', 'plan', '--no-session-persistence', ...noTools,
      '--settings', '{"disableAllHooks":true}'],
    zcode: ['--mode', 'plan', '--workflow-mode', 'disabled', '--no-browser-state', '--output-format', 'json', '--disallowed-tools',
      'Bash,Shell,Read,Glob,Grep,Edit,Write,MultiEdit,ApplyPatch,NotebookEdit,WebSearch,WebFetch,Agent,Task,Skill,Workflow,CreateSession,SendMessage,AskUserQuestion,Browser']
  }
  let parsed: unknown = ['{default}']
  if (config.template?.trim()) {
    try { parsed = JSON.parse(config.template) } catch { throw new Error('CLI 命令模板必须为 JSON 字符串数组') }
  }
  if (!Array.isArray(parsed) || parsed[0] !== '{default}' || (parsed.length - 1) % 2 !== 0 || parsed.length > 7) {
    throw new Error('CLI 模板须以 "{default}" 开头，可附加受支持的选项和值')
  }
  const allowed = id === 'zcode' ? ['--locale'] : id === 'claude' ? ['--model', '--max-turns'] : ['--model']
  const args = [...options[id]]
  const seen = new Set<string>()
  for (let i = 1; i < parsed.length; i += 2) {
    const [flag, val] = [parsed[i], parsed[i + 1]]
    if (!allowed.includes(flag) || seen.has(flag) || typeof val !== 'string' || !/^[a-z\d][a-z\d._:/-]{0,99}$/i.test(val)
      || (flag === '--max-turns' && !/^[1-9]\d?$/.test(val)) || (flag === '--locale' && !['auto', 'en-US', 'zh-CN'].includes(val))) {
      throw new Error('命令模板只能使用受支持的模型、轮数或语言选项，不能替换安全参数')
    }
    seen.add(flag)
    args.push(flag, val)
  }
  if (id === 'codex') args.push('-')
  if (id === 'zcode') {
    if (prompt.length > 12_000) throw new Error('该版本 ZCode 使用命令行输入，小型差异才可原生审阅；请导出审阅包后导入报告')
    args.push('--prompt', prompt)
  }
  return { args, stdin: id === 'zcode' ? '' : prompt }
}

function cleanEnvironment(id: ReviewCliId, temp: string): NodeJS.ProcessEnv {
  const keys = ['PATH', 'SYSTEMROOT', 'WINDIR', 'COMSPEC', 'LANG', 'LC_ALL', ...authVariables[id]]
  if (id === 'claude' || id === 'codex') keys.push('HOME', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA')
  if (id === 'codex') keys.push('CODEX_HOME')
  const env = Object.fromEntries(keys.flatMap((k) => {
    const value = envValue(k)
    return value ? [[k, value]] : []
  }))
  return {
    ...env, TMP: temp, TEMP: temp, TMPDIR: temp, NO_COLOR: '1', CI: '1',
    ...(id === 'qodercli' || id === 'zcode' ? { HOME: temp, USERPROFILE: temp, APPDATA: temp, LOCALAPPDATA: temp } : {}),
    ...(id === 'qodercli' ? { QODER_CONFIG_DIR: join(temp, 'qoder-home') } : {})
  }
}

function redact(s: string, inputEnv: NodeJS.ProcessEnv): string {
  let text = s.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '')
  for (const key of Object.values(authVariables).flat()) {
    const value = inputEnv[key]
    if (value) text = text.split(value).join('[已隐藏凭据]')
  }
  return text.replace(/\b(?:gh[pousr]_[a-zA-Z\d]+|github_pat_[a-zA-Z\d_]+|sk-[a-zA-Z\d_-]{12,})\b/g, '[已隐藏凭据]')
}

function resolvedEntry(file: string, args: string[], env: NodeJS.ProcessEnv): { cmd: string; args: string[]; env: NodeJS.ProcessEnv } {
  const ext = extname(file).toLowerCase()
  if (['.cmd', '.bat', '.ps1'].includes(ext)) throw new Error('请配置原生 .exe 或 .js/.cjs/.mjs 入口；不通过 Shell 执行包装脚本')
  return ['.js', '.cjs', '.mjs'].includes(ext)
    ? { cmd: process.execPath, args: [file, ...args], env: { ...env, ELECTRON_RUN_AS_NODE: '1' } }
    : { cmd: file, args, env }
}

function stopTree(pid: number, fallback: () => void): void {
  if (!windows) {
    try { process.kill(-pid, 'SIGKILL') } catch { fallback() }
    return
  }
  const root = envValue('SYSTEMROOT')
  if (!root) { fallback(); return }
  const killer = spawn(win32.join(root, 'System32', 'taskkill.exe'), ['/pid', String(pid), '/t', '/f'], { windowsHide: true, stdio: 'ignore' })
  killer.once('error', fallback)
  killer.once('exit', (code) => { if (code) fallback() })
}

export function runCliProcess(file: string, args: string[], stdin: string, cwd: string, env: NodeJS.ProcessEnv, signal: AbortSignal, timeoutMs: number): Promise<string> {
  if (signal.aborted) return Promise.reject(new CliFailure('已取消', 'cancelled'))
  const entry = resolvedEntry(file, args, env)
  return new Promise((resolve, reject) => {
    const child = spawn(entry.cmd, entry.args, { cwd, env: entry.env, windowsHide: true, detached: !windows, shell: false })
    let stdout = '', stderr = '', failure: CliFailure | undefined
    let fallbackTimer: ReturnType<typeof setTimeout> | undefined
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    const abort = (reason: CliFailure) => {
      if (failure) return
      failure = reason
      if (child.pid) stopTree(child.pid, () => child.kill('SIGKILL'))
      fallbackTimer = setTimeout(() => {
        child.stdout.destroy(); child.stderr.destroy(); child.stdin.destroy()
        finish(reason)
      }, 2000)
    }
    const collect = (chunk: string, error: boolean) => {
      if (failure) return
      if (stdout.length + stderr.length + chunk.length > REPORT_LIMIT) {
        abort(new CliFailure('CLI 输出超过上限', 'other')); return
      }
      if (error) stderr += chunk
      else stdout += chunk
    }
    const onCancel = () => abort(new CliFailure('已取消', 'cancelled'))
    const timer = setTimeout(() => abort(new CliFailure('CLI 审阅超时', 'timeout')), timeoutMs)
    const finish = (err?: Error) => {
      clearTimeout(timer)
      clearTimeout(fallbackTimer)
      signal.removeEventListener('abort', onCancel)
      if (err) reject(err)
      else resolve(stdout)
    }
    signal.addEventListener('abort', onCancel, { once: true })
    child.stdout.on('data', (chunk: string) => collect(chunk, false))
    child.stderr.on('data', (chunk: string) => collect(chunk, true))
    child.stdin.on('error', () => {})
    child.once('error', () => finish(new CliFailure('无法启动 CLI，请检查可执行路径', 'other')))
    child.once('close', (code) => finish(failure || (code === 0 ? undefined
      : new CliFailure(`CLI 已退出（${code ?? 'signal'}）；请检查版本、登录状态和命令模板`, 'other', redact(stderr || stdout, env).slice(0, 20_000)))))
    child.stdin.end(stdin, 'utf8')
  })
}

async function executable(id: ReviewCliId, config: Config): Promise<string | undefined> {
  if (config.path?.trim() && !isAbsolute(config.path.trim())) throw new Error('CLI 路径必须为绝对路径')
  const names = id === 'qodercli' ? ['qodercli', 'qoder'] : [id]
  const paths = config.path?.trim() ? [config.path.trim()] : (envValue('PATH') ?? '').split(delimiter)
    .filter((p) => isAbsolute(p)).flatMap((dir) => names.flatMap((name) => windows ? [join(dir, name + '.exe')] : [join(dir, name)]))
  for (const file of paths) {
    if (['.cmd', '.bat', '.ps1'].includes(extname(file).toLowerCase())) continue
    try {
      if (!(await fs.stat(file)).isFile()) continue
      await fs.access(file, windows ? constants.F_OK : constants.X_OK)
      return file
    } catch { /* Try the next PATH entry. */ }
  }
}

export class NativeReview {
  constructor(private settings: () => ReviewCliSettings = () => ({}), private timeoutMs = 120_000) {}

  async list(): Promise<ReviewCliProbe[]> {
    return Promise.all(ids.map(async (id) => (await this.inspect(id)).probe))
  }

  private async inspect(id: ReviewCliId): Promise<{ probe: ReviewCliProbe; file?: string; config: Config }> {
    const config = this.settings()[id] ?? {}
    const probe: ReviewCliProbe = { id, name: REVIEW_CLIS[id], available: false }
    let temp: string | undefined
    try {
      const file = await executable(id, config)
      if (!file) return { probe: { ...probe, reason: '未找到可执行入口（Windows 请设置 .exe 或 Node 入口）' }, config }
      temp = await fs.mkdtemp(join(tmpdir(), 'gitloom-cli-probe-'))
      const version = (await runCliProcess(file, ['--version'], '', temp, cleanEnvironment(id, temp), new AbortController().signal, 3500))
        .match(/\bv?\d+\.\d+(?:\.\d+)?(?:[-+][\w.-]+)?\b/)?.[0]
      if (!version) return { probe: { ...probe, reason: '无法识别已安装版本' }, config }
      if (!config.enabled) return { probe: { ...probe, version, reason: '已安装；请在设置中明确启用原生运行' }, config }
      buildCliCommand(id, '', config)
      return { probe: { ...probe, version, available: true }, file, config }
    } catch { return { probe: { ...probe, reason: '无法探测 CLI 版本或命令模板无效' }, config } }
    finally { if (temp) await fs.rm(temp, { recursive: true, force: true }).catch(() => {}) }
  }

  async adapter(id: ReviewCliId) {
    if (!ids.includes(id)) throw new Error('未知的 CLI 方案')
    const { probe, file, config } = await this.inspect(id)
    if (!probe.available || !file) throw new Error(probe.reason ?? 'CLI 不可用')
    const adapter: ReviewAdapter<ReviewInputPackage> = {
      execution: 'native-cli',
      run: async (input, signal, tree = []) => {
        signal.throwIfAborted()
        const command = buildCliCommand(id, reviewPrompt(input), config)
        const temp = await fs.mkdtemp(join(tmpdir(), 'gitloom-native-review-'))
        const workspace = join(temp, 'snapshot')
        const runtime = join(temp, 'runtime')
        try {
          await fs.mkdir(workspace)
          await fs.mkdir(runtime)
          if (tree.length) await writeSnapshotText(join(workspace, 'snapshot-files'), tree)
          await writeReviewPackage(workspace, input, true)
          await setWorkspaceMode(workspace, true)
          const env = cleanEnvironment(id, runtime)
          const output = await runCliProcess(file, command.args, command.stdin, workspace, env, signal, this.timeoutMs)
          try { return parseVendorReport(output) } catch {
            throw new CliFailure('CLI 未返回可解析的审阅报告', 'other', redact(output, env).slice(0, 20_000))
          }
        } finally {
          await setWorkspaceMode(workspace, false)
          await fs.rm(temp, { recursive: true, force: true }).catch(() => {})
        }
      }
    }
    return { adapter, cli: { id, name: probe.name, version: probe.version }, route: [file, probe.version, config.template ?? ''] }
  }
}
