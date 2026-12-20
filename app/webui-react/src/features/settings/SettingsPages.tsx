import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { api } from '@/api/client'
import { Button } from '@/components/ui/button'
import { fieldClass, Notice, Page } from '@/components/Page'
import { cn } from '@/lib/utils'

const settingsNavigation = [
  ['/admin/update', '自动更新', '检查并安装新版本'],
  ['/admin/tags', '标签', '管理系统标签库'],
  ['/admin/llm', 'LLM', 'OpenAI 兼容 API 配置'],
  ['/admin/proxy', '代理', '全局代理与代理列表'],
  ['/admin/deliver', 'Webhook 投递', '将处理后的条目推送到指定地址'],
  ['/admin/backup', '备份与恢复', '导入导出信源、条目、插件和 Pipeline'],
] as const

export function SettingsLayout() {
  return <div className="master-detail-layout">
    <aside className="flex min-h-0 flex-col overflow-hidden border-r bg-card max-md:border-b max-md:border-r-0">
      <header className="flex h-[4.5rem] flex-col justify-center border-b px-3">
        <h1 className="text-base font-semibold tracking-tight">设置</h1>
        <p className="mt-1 text-xs text-muted-foreground">管理应用配置</p>
      </header>
      <nav className="min-h-0 flex-1 overflow-y-auto" aria-label="设置项目">
        {settingsNavigation.map(([href, label, description]) =>
          <NavLink key={href} to={href} className={({ isActive }) => cn(
            'skill-chapter-button',
            isActive && 'skill-chapter-button--active',
          )}>
            <span>{label}</span>
            <small>{description}</small>
          </NavLink>)}
      </nav>
    </aside>
    <section className="settings-detail min-h-0 overflow-y-auto bg-background px-5 py-6 sm:px-6">
      <Outlet />
    </section>
  </div>
}

function SavePage({ title, description, load, save, children }: {
  title: string; description: string
  load: () => Promise<void>; save: () => Promise<void>
  children: React.ReactNode
}) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => { setBusy(true); load().catch(e => setMessage(String(e))).finally(() => setBusy(false)) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const submit = async () => { setBusy(true); setMessage(''); try { await save(); setMessage('已保存') } catch (e) { setMessage(String(e)) } finally { setBusy(false) } }
  return <Page title={title} description={description} actions={<Button onClick={submit} disabled={busy}>{busy ? '处理中…' : '保存'}</Button>}>
    <div className="space-y-4">{children}</div>{message && <Notice error={message !== '已保存'}>{message}</Notice>}
  </Page>
}

type WebhookSettings = { urls: string[]; hasToken: boolean }

export function DeliverPage() {
  const [addresses, setAddresses] = useState('')
  const [token, setToken] = useState('')
  const [saved, setSaved] = useState<WebhookSettings>({ urls: [], hasToken: false })
  const [clearToken, setClearToken] = useState(false)
  const [testing, setTesting] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; message: string }>()
  const urls = addresses.split('\n').map(url => url.trim()).filter(Boolean)
  const savedUrls = new Set(saved.urls)
  const canReuseToken = saved.hasToken && urls.length > 0 && urls.every(url => savedUrls.has(url))

  const applySettings = (config: WebhookSettings) => {
    setSaved(config)
    setAddresses(config.urls.join('\n'))
    setToken('')
    setClearToken(false)
  }
  const load = async () => applySettings(await api<WebhookSettings>('/api/deliver'))
  const request = (method: 'PUT' | 'POST') => ({
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ urls, token: clearToken ? '' : token || undefined }),
  })
  const save = async () => applySettings(await api<WebhookSettings>('/api/deliver', request('PUT')))
  const test = async () => {
    setTesting(true)
    setResult(undefined)
    try {
      const { results } = await api<{ results: { status: number }[] }>('/api/deliver/test', request('POST'))
      const statuses = results.map(r => `HTTP ${r.status}`).join('、')
      setResult({ ok: true, message: `测试成功（${statuses}）` })
    } catch (err) {
      setResult({ ok: false, message: err instanceof Error ? err.message : String(err) })
    } finally {
      setTesting(false)
    }
  }

  return <SavePage title="Webhook 投递" description="Pipeline 完成后，将条目和信源标识以 JSON 格式 POST 到每个地址。" load={load} save={save}>
    <label className="block text-sm">Webhook URL
      <textarea className={`${fieldClass} mt-1.5 font-mono`} rows={3} spellCheck={false} disabled={testing}
        value={addresses} onChange={e => { setAddresses(e.target.value); setResult(undefined) }}
        placeholder="https://example.com/hooks/rssany" />
      <span className="mt-1 block text-xs text-muted-foreground">每行填写一个完整地址。清空并保存即可停止投递。</span>
    </label>
    <label className="block text-sm">Bearer Token（可选）
      <input className={`${fieldClass} mt-1.5`} type="password" autoComplete="off" disabled={testing || clearToken}
        placeholder={canReuseToken && !clearToken ? '已配置，留空沿用' : '未填写时不发送令牌'}
        value={token} onChange={e => { setToken(e.target.value); setResult(undefined) }} />
      <span className="mt-1.5 block text-xs text-muted-foreground">
        {saved.hasToken && !canReuseToken ? '地址变更后，保存将清除原令牌。如需鉴权，请重新填写。' : '填写后，所有地址都会收到这个令牌。'}
      </span>
    </label>
    {(canReuseToken || clearToken) && !token && <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={clearToken} disabled={testing}
        onChange={e => { setClearToken(e.target.checked); setResult(undefined) }} />
      清除已保存的令牌
    </label>}
    <div className="flex flex-wrap items-center gap-3 pt-1">
      <Button variant="outline" onClick={test} disabled={testing || !addresses.trim()}>{testing ? '发送中…' : '发送测试条目'}</Button>
      <span className="text-xs text-muted-foreground">向上方每个地址发送一条示例，可能触发下游操作。无需先保存。</span>
    </div>
    {result && <Notice error={!result.ok}>{result.message}</Notice>}
  </SavePage>
}

export function LlmPage() {
  const [baseUrl,setBaseUrl]=useState(''); const [model,setModel]=useState(''); const [apiKey,setApiKey]=useState(''); const [hasKey,setHasKey]=useState(false); const [test,setTest]=useState('')
  const load=async()=>{const d=await api<{baseUrl?:string;model?:string;hasApiKey?:boolean}>('/api/llm');setBaseUrl(d.baseUrl??'');setModel(d.model??'');setHasKey(Boolean(d.hasApiKey))}
  const save=async()=>{const d=await api<{hasApiKey?:boolean}>('/api/llm',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({baseUrl,model,...(apiKey?{apiKey}: {})})});setHasKey(Boolean(d.hasApiKey));setApiKey('')}
  const testIt=async()=>{setTest('测试中…');try{const d=await api<{reply?:string}>('/api/llm/test',{method:'POST'});setTest(`连接成功${d.reply?`：${d.reply}`:''}`)}catch(e){setTest(String(e))}}
  return <SavePage title="LLM" description="配置 OpenAI 兼容接口" load={load} save={save}>
    <label className="block text-sm">Base URL<input className={`${fieldClass} mt-1.5`} value={baseUrl} onChange={e=>setBaseUrl(e.target.value)} /></label>
    <label className="block text-sm">模型<input className={`${fieldClass} mt-1.5`} value={model} onChange={e=>setModel(e.target.value)} /></label>
    <label className="block text-sm">API Key<input className={`${fieldClass} mt-1.5`} value={apiKey} onChange={e=>setApiKey(e.target.value)} type="password" placeholder={hasKey?'已配置；留空保持不变':'sk-…'} /></label>
    <div className="flex items-center gap-3 pt-1"><Button variant="outline" onClick={testIt}>测试连接</Button>{test&&<span className={`text-sm ${!test.includes('成功')&&!test.includes('中')?'text-destructive':'text-muted-foreground'}`}>{test}</span>}</div>
  </SavePage>
}

export function ProxyPage() {
  const [globalProxy,setGlobalProxy]=useState('');const [proxyList,setProxyList]=useState('')
  const load=async()=>{const d=await api<{globalProxy?:string;proxyList?:string[]}>('/api/proxy');setGlobalProxy(d.globalProxy??'');setProxyList((d.proxyList??[]).join('\n'))}
  const save=async()=>{await api('/api/proxy',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({globalProxy,proxyList:proxyList.split('\n').map(x=>x.trim()).filter(Boolean)})})}
  return <SavePage title="代理" description="维护信源可选代理；配置后不会自动应用，需在境外信源中选择默认或自定义代理" load={load} save={save}>
    <label className="block text-sm">默认代理<input className={`${fieldClass} mt-1.5`} value={globalProxy} onChange={e=>setGlobalProxy(e.target.value)} placeholder="http://127.0.0.1:7890" /></label>
    <label className="block text-sm">代理列表（每行一个）<textarea className={`${fieldClass} mt-1.5 min-h-40 font-mono`} value={proxyList} onChange={e=>setProxyList(e.target.value)} /></label>
  </SavePage>
}

type TagStat={tag:string;count:number}
export function TagsPage(){
  const [tags,setTags]=useState<string[]>([]);const [stats,setStats]=useState<TagStat[]>([]);const [newTag,setNewTag]=useState('')
  const load=async()=>{const d=await api<{tags?:string[];stats?:TagStat[]}>('/api/tags');setTags(d.tags??[]);setStats(d.stats??[])}
  const save=async()=>{await api('/api/tags',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({tags})})}
  return <SavePage title="标签" description="管理 Pipeline 使用的系统标签" load={load} save={save}>
    <form className="flex gap-2" onSubmit={e=>{e.preventDefault();const t=newTag.trim();if(t&&!tags.includes(t))setTags([...tags,t]);setNewTag('')}}><input className={fieldClass} value={newTag} onChange={e=>setNewTag(e.target.value)} placeholder="新标签" /><Button type="submit">添加</Button></form>
    <div className="flex flex-wrap gap-2">{tags.map(tag=><button key={tag} className="rounded-full border bg-card px-3 py-1.5 text-sm hover:border-destructive" title="点击移除" onClick={()=>setTags(tags.filter(t=>t!==tag))}>{tag}<span className="ml-1 text-muted-foreground">{stats.find(s=>s.tag===tag)?.count??0}</span></button>)}</div>
  </SavePage>
}

export function BackupPage() {
  const sourcesInput = useRef<HTMLInputElement>(null)
  const itemsInput = useRef<HTMLInputElement>(null)
  const pluginsInput = useRef<HTMLInputElement>(null)
  const pipelinesInput = useRef<HTMLInputElement>(null)
  const [sourcesMode, setSourcesMode] = useState<'merge' | 'replace'>('merge')
  const [itemsMode, setItemsMode] = useState<'merge' | 'replace'>('merge')
  const [pluginsMode, setPluginsMode] = useState<'merge' | 'replace'>('merge')
  const [pipelinesMode, setPipelinesMode] = useState<'merge' | 'replace'>('merge')
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)

  type BackupKind = 'sources' | 'items' | 'plugins' | 'pipelines'
  const backupLabel: Record<BackupKind, string> = {
    sources: '信源列表',
    items: 'FeedItem',
    plugins: '插件（采集器）',
    pipelines: 'Pipeline',
  }
  const inputFor = (kind: BackupKind) => ({
    sources: sourcesInput,
    items: itemsInput,
    plugins: pluginsInput,
    pipelines: pipelinesInput,
  })[kind]
  const modeFor = (kind: BackupKind) => ({
    sources: sourcesMode,
    items: itemsMode,
    plugins: pluginsMode,
    pipelines: pipelinesMode,
  })[kind]

  const exportBackup = async (kind: BackupKind) => {
    setBusy(`${kind}-export`); setMessage(''); setError(false)
    try {
      const response = await fetch(`/api/backup/${kind}`)
      if (!response.ok) throw new Error(`导出失败（HTTP ${response.status}）`)
      const blob = await response.blob()
      const disposition = response.headers.get('Content-Disposition') ?? ''
      const filename = disposition.match(/filename="([^"]+)"/)?.[1] ?? `rssany-${kind}-${new Date().toISOString().slice(0, 10)}.json`
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url; link.download = filename; link.click()
      URL.revokeObjectURL(url)
      setMessage(`${backupLabel[kind]} 已导出`)
    } catch (e) {
      setError(true); setMessage(String(e))
    } finally {
      setBusy('')
    }
  }

  const importFile = async (kind: BackupKind, file: File) => {
    setBusy(`${kind}-import`); setMessage(''); setError(false)
    try {
      const backup = JSON.parse(await file.text()) as unknown
      const mode = modeFor(kind)
      const result = await api<{ sources?: number; items?: number; insertedItems?: number; updatedItems?: number; plugins?: number; pipelines?: number; steps?: number }>(`/api/backup/${kind}/import`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode, backup }),
      })
      setMessage(kind === 'sources'
        ? `信源导入完成：当前共 ${result.sources ?? 0} 个信源`
        : kind === 'items'
          ? `FeedItem 导入完成：处理 ${result.items ?? 0} 个条目（新增 ${result.insertedItems ?? 0}，更新 ${result.updatedItems ?? 0}）`
          : kind === 'plugins'
            ? `插件导入完成：当前共 ${result.plugins ?? 0} 个采集器`
            : `Pipeline 导入完成：当前共 ${result.pipelines ?? 0} 个用户 Pipeline，启用 ${result.steps ?? 0} 步`)
    } catch (e) {
      setError(true); setMessage(e instanceof SyntaxError ? '所选文件不是有效的 JSON' : String(e))
    } finally {
      const input = inputFor(kind).current
      if (input) input.value = ''
      setBusy('')
    }
  }

  return <Page title="备份与恢复" description="信源、FeedItem、插件和 Pipeline 可分别导入导出，互不影响" className="max-w-none [&>header]:mb-0 [&>header]:pb-6">
    <div className="-mx-5 border-y sm:-mx-6">
      <section className="flex w-full flex-col gap-4 px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 lg:max-w-md">
          <h2 className="text-sm font-semibold">信源列表</h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">只处理信源配置，不读取或修改 FeedItem。</p>
        </div>
        <div className="ml-auto flex w-full shrink-0 flex-wrap items-center justify-end gap-3 lg:w-auto">
          <Button onClick={() => void exportBackup('sources')} disabled={Boolean(busy)}>导出</Button>
          <Button variant={sourcesMode === 'replace' ? 'destructive' : 'outline'} onClick={() => sourcesInput.current?.click()} disabled={Boolean(busy)}>导入</Button>
          <label className="flex items-center gap-2 text-sm"><input type="radio" checked={sourcesMode === 'merge'} onChange={() => setSourcesMode('merge')} />合并</label>
          <label className="flex items-center gap-2 text-sm"><input type="radio" checked={sourcesMode === 'replace'} onChange={() => setSourcesMode('replace')} />替换</label>
        </div>
        <input ref={sourcesInput} className="hidden" type="file" accept="application/json,.json" onChange={e => { const file = e.target.files?.[0]; if (file) void importFile('sources', file) }} />
      </section>
      <section className="flex w-full flex-col gap-4 border-t px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 lg:max-w-md">
          <h2 className="text-sm font-semibold">FeedItem 条目</h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">只处理全部条目及正文、标签、译文和时间字段，不修改信源列表。</p>
        </div>
        <div className="ml-auto flex w-full shrink-0 flex-wrap items-center justify-end gap-3 lg:w-auto">
          <Button onClick={() => void exportBackup('items')} disabled={Boolean(busy)}>导出</Button>
          <Button variant={itemsMode === 'replace' ? 'destructive' : 'outline'} onClick={() => itemsInput.current?.click()} disabled={Boolean(busy)}>导入</Button>
          <label className="flex items-center gap-2 text-sm"><input type="radio" checked={itemsMode === 'merge'} onChange={() => setItemsMode('merge')} />合并</label>
          <label className="flex items-center gap-2 text-sm"><input type="radio" checked={itemsMode === 'replace'} onChange={() => setItemsMode('replace')} />替换</label>
        </div>
        <input ref={itemsInput} className="hidden" type="file" accept="application/json,.json" onChange={e => { const file = e.target.files?.[0]; if (file) void importFile('items', file) }} />
      </section>
      <section className="flex w-full flex-col gap-4 border-t px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 lg:max-w-md">
          <h2 className="text-sm font-semibold">插件（采集器）</h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">导出或恢复运行时采集器源码。导入会执行插件代码，仅请选择可信备份；恢复仅允许从本机页面操作。</p>
        </div>
        <div className="ml-auto flex w-full shrink-0 flex-wrap items-center justify-end gap-3 lg:w-auto">
          <Button onClick={() => void exportBackup('plugins')} disabled={Boolean(busy)}>导出</Button>
          <Button variant={pluginsMode === 'replace' ? 'destructive' : 'outline'} onClick={() => pluginsInput.current?.click()} disabled={Boolean(busy)}>导入</Button>
          <label className="flex items-center gap-2 text-sm"><input type="radio" checked={pluginsMode === 'merge'} onChange={() => setPluginsMode('merge')} />合并</label>
          <label className="flex items-center gap-2 text-sm"><input type="radio" checked={pluginsMode === 'replace'} onChange={() => setPluginsMode('replace')} />替换</label>
        </div>
        <input ref={pluginsInput} className="hidden" type="file" accept="application/json,.json" onChange={e => { const file = e.target.files?.[0]; if (file) void importFile('plugins', file) }} />
      </section>
      <section className="flex w-full flex-col gap-4 border-t px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 lg:max-w-md">
          <h2 className="text-sm font-semibold">Pipeline</h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">导出用户 Pipeline 源码及当前启用顺序。导入会执行 Pipeline 代码，仅请选择可信备份；恢复仅允许从本机页面操作。</p>
        </div>
        <div className="ml-auto flex w-full shrink-0 flex-wrap items-center justify-end gap-3 lg:w-auto">
          <Button onClick={() => void exportBackup('pipelines')} disabled={Boolean(busy)}>导出</Button>
          <Button variant={pipelinesMode === 'replace' ? 'destructive' : 'outline'} onClick={() => pipelinesInput.current?.click()} disabled={Boolean(busy)}>导入</Button>
          <label className="flex items-center gap-2 text-sm"><input type="radio" checked={pipelinesMode === 'merge'} onChange={() => setPipelinesMode('merge')} />合并</label>
          <label className="flex items-center gap-2 text-sm"><input type="radio" checked={pipelinesMode === 'replace'} onChange={() => setPipelinesMode('replace')} />替换</label>
        </div>
        <input ref={pipelinesInput} className="hidden" type="file" accept="application/json,.json" onChange={e => { const file = e.target.files?.[0]; if (file) void importFile('pipelines', file) }} />
      </section>
    </div>
    {message && <Notice error={error}>{message}</Notice>}
  </Page>
}
