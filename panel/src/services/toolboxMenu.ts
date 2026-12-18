import { icon } from '../utils/icon'
import { getLocale } from '../i18n'

const label = (zh: string, en: string) => getLocale() === 'zh-CN' ? zh : en
const find = (selector: string) => document.querySelector<HTMLElement>(selector)!
export function initToolboxMenu(): () => void {
  const rail = find('#toolboxSidebar')
  const tabs = find('#mainTabs')
  const abort = new AbortController()
  const options = { signal: abort.signal }
  rail.hidden = false
  const theme = find('.toolbox-sidebar-footer')
  const dock = document.createElement('div')
  dock.className = 'studio-dock'
  rail.append(dock)
  const close = () => document.querySelectorAll<HTMLDetailsElement>('.studio-pop[open]').forEach(item => item.open = false)
  function popup(title: string, glyph: string, text = true) {
    const el = document.createElement('details')
    el.className = 'studio-pop'
    const summary = document.createElement('summary')
    summary.title = title
    summary.setAttribute('aria-label', title)
    summary.innerHTML = icon(glyph, 16)
    if (text) summary.append(title)
    const panel = document.createElement('div')
    panel.className = 'studio-pop-body'
    el.append(summary, panel)
    el.ontoggle = () => {
      if (!el.open) return
      const box = summary.getBoundingClientRect()
      const x = dock.contains(el) ? box.right + 10 : box.right - panel.offsetWidth
      panel.style.left = Math.max(6, Math.min(innerWidth - panel.offsetWidth - 6, x)) + 'px'
      panel.style.top = Math.max(6, Math.min(innerHeight - panel.offsetHeight - 8, box.bottom + 6)) + 'px'
    }
    return { el, panel, summary }
  }
  const palette = popup(label('主题切换', 'Theme'), 'palette', false)
  palette.panel.append(theme, find('#buildTime'))
  dock.append(find('#localUrlBtn'), palette.el, find('#settingsBtn'))
  const artist = find('#mainTabs [data-section=artist]')
  const sections = ['local','lora','prompt','clothing','prompt-freq','outputs']
  tabs.append(artist)
  const buttons = sections.map(id => find('#mainTabs [data-section="' + id + '"]'))
  buttons.forEach((item, i) => {
    const text = i === 3 ? label('预设库 · 服装库','Presets · Clothing') : item.title
    item.title = text + '  ·  ' + (i+1)
    item.setAttribute('aria-label', text)
    item.setAttribute('aria-keyshortcuts', String(i+1))
  })
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') close()
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        !/^[1-6]$/.test(event.key) || (event.target as Element)?.closest?.('input,textarea,select,[contenteditable=true],[role=dialog]') ||
        document.querySelector('dialog[open],.modal-overlay.active,.modal-overlay.show')) return
    event.preventDefault()
    buttons[Number(event.key)-1].click()
  },options)
  document.addEventListener('pointerdown', e => {
    for (const d of document.querySelectorAll<HTMLDetailsElement>('.studio-pop[open]')) if (!d.contains(e.target as Node)) d.open = false
  },options)
  tabs.addEventListener('click', close, options)
  const out = find('.outputs-toolbar')
  const tree = find('#toolboxOutputsSlot')
  const toggle = find('#toolboxFoldersToggle')
  toggle.innerHTML = icon('panelLeft',16)
  toggle.title = label('目录树','Directories')
  toggle.setAttribute('aria-label',toggle.title)
  toggle.setAttribute('aria-controls',tree.id)
  const setTree = (open: boolean) => {
    document.body.classList.toggle('studio-tree', open)
    toggle.setAttribute('aria-expanded', String(open))
    window.dispatchEvent(new Event('resize'))
  }
  const narrow = window.matchMedia('(max-width:900px)')
  const adaptTree = () => setTree(!narrow.matches && localStorage.getItem('tk.outputs.tree') !== 'closed')
  narrow.addEventListener('change',adaptTree,options)
  adaptTree()
  document.addEventListener('pointerdown', event => {
    if(narrow.matches && document.body.classList.contains('studio-tree') && !tree.contains(event.target as Node) && !toggle.contains(event.target as Node)) setTree(false)
  },options)
  toggle.onclick = () => {
    const open = !document.body.classList.contains('studio-tree')
    if(!narrow.matches) localStorage.setItem('tk.outputs.tree',open ? 'open' : 'closed')
    setTree(open)
  }
  const more = popup(label('更多操作','More actions'), 'moreHorizontal', false)
  const filters = find('.outputs-toolbar > .outputs-more')
  const filterPanel = filters.querySelector<HTMLElement>('.outputs-more-panel')!
  filterPanel.prepend(find('#outputsFilterPanel'))
  const summary = filters.querySelector('summary')!
  summary.innerHTML = icon('slidersHorizontal',15)
  summary.append(label('筛选','Filters'))
  find('#outputsFilterBody').classList.remove('collapsed')
  find('.outputs-filter-toggle-arrow')?.classList.add('expanded')
  const status = find('.outputs-results-line')
  out.prepend(toggle, status)
  more.panel.append(find('.outputs-recognition-menu'),find('.outputs-export-menu'),find('#outputsIndexStatus'),find('#outputsRefreshStatus'))
  out.append(filters,find('.outputs-view-switch'),more.el,find('.outputs-toolbar > .outputs-organize-btn'))
  more.panel.append(find('.outputs-toolbar > .outputs-select-btn'),find('.outputs-toolbar > .outputs-refresh-btn'))
  const local = find('.local-toolbar')
  const localFilters = popup(label('筛选','Filters'), 'slidersHorizontal')
  if (!find('.local-index-rail')) {
    const index = document.createElement('aside')
    index.className='local-index-rail'
    const old = find('#localCategoryMenu')
    localFilters.panel.append(find('#localCategoryQuickFilters'))
    index.append(find('#localCategoryMenu input'),find('#toolboxLocalCategorySlot'))
    find('.local-split').prepend(index)
    const fold=document.createElement('button')
    fold.className='local-rail-toggle'
    fold.innerHTML=icon('panelLeft',16)
    fold.title=toggle.title
    local.prepend(fold)
    const sync=()=> {
      const hidden=localStorage.getItem('tk.category.hidden')==='1'
      find('.local-container').classList.toggle('local-rail-collapsed',hidden)
      fold.setAttribute('aria-expanded',String(!hidden))
    }
    fold.onclick=()=>{localStorage.setItem('tk.category.hidden',fold.getAttribute('aria-expanded')==='true'?'1':'0');sync()}
    sync()
    old.hidden=true
  }
  const actions = find('.local-toolbar-more-actions')
  const views = find('.local-display-toggle')
  actions.append(find('#localMatchAllBtn'),find('#localBatchToggleBtn'),find('.local-view-tabs'))
  const fields = find('.local-sidebar-filters')
  localFilters.panel.append(fields,find('#localBaseModelPanel'))
  const density = document.createElement('input')
  density.type='range'
  density.min='184'
  density.max='380'
  density.value=localStorage.getItem('tk.cover.width') || '246'
  const densityLabel = document.createElement('label')
  const syncWidth = () => {
    densityLabel.textContent = label('封面宽度 ','Cover width ') + density.value + ' px'
    document.documentElement.style.setProperty('--studio-cover',density.value+'px')
  }
  density.id='studioCoverWidth'
  densityLabel.htmlFor=density.id
  density.oninput=()=>{syncWidth(); localStorage.setItem('tk.cover.width',density.value)}
  syncWidth()
  localFilters.panel.append(densityLabel,density)
  const title = document.createElement('strong')
  title.className='studio-location'
  const syncCategory = () => {
    const name = document.querySelector('.local-grid-cat-btn.active .local-grid-cat-label')?.textContent?.trim()
    title.title = title.textContent = name || label('本地 LoRA','Local LoRAs')
  }
  const observer = new MutationObserver(syncCategory)
  observer.observe(find('#localGridCategoryList'),{childList:true,subtree:true,attributes:true,attributeFilter:['class']})
  syncCategory()
  const scan = find('#localScanBtn')
  scan.textContent=label('扫描更新','Scan')
  local.append(title,find('#localScanStats'),find('.local-sidebar-search'),localFilters.el,views,find('.local-toolbar-more'),scan)
  const countFilters = () => {
    const count = [...filterPanel.querySelectorAll('input')].filter(i=>i.type==='checkbox'?i.checked:!!i.value).length +
      filterPanel.querySelectorAll('.outputs-filter-flag-btn.active,.outputs-period-btn.active:not([data-period=""]),.outputs-filter-btn.active:not([data-filter="all"])').length
    summary.dataset.count = count ? String(count) : ''
    const n = Number((find('#localFilter') as HTMLSelectElement).value !== 'all') + Number(!!find('#localBaseModelPanel')?.querySelector('.local-bm-toggle.has-filter'))
    localFilters.summary.dataset.count = n ? String(n) : ''
  }
  for (const view of [localFilters.el,filters]) for (const type of ['input','change','click']) view.addEventListener(type, () => queueMicrotask(countFilters),options)
  countFilters()
  const controls = find('#sectionLora .ctrl-group')
  const extra = popup(label('更多筛选','More filters'),'slidersHorizontal')
  const tools = document.createElement('div')
  tools.className='studio-tools'
  tools.append(find('#batchModeBtn'),find('#addLoraBtn'),find('#clearHiddenBtn'))
  extra.panel.append(find('#qualityFilter'),find('#nsfwFilter'),find('#tagInput'),tools,find('.quick-fetch-group'),find('#sectionLora .stats-bar'))
  const periods = find('#sectionLora .period-group')
  const select = document.createElement('select')
  select.setAttribute('aria-label',label('时间范围','Period'))
  const syncPeriod = () => {
    const active=periods.querySelector<HTMLElement>('.period-btn.active')
    select.value=active?.dataset.period || 'AllTime'
  }
  const choices=[...periods.querySelectorAll<HTMLElement>('.period-btn')]
  for(const item of choices) select.add(new Option(item.textContent?.trim(),item.dataset.period))
  select.onchange=()=>choices[select.selectedIndex]?.click()
  const periodObserver = new MutationObserver(syncPeriod)
  periodObserver.observe(periods,{attributes:true,subtree:true,attributeFilter:['class']})
  syncPeriod()
  periods.hidden=true
  const fetchButton=document.createElement('button')
  fetchButton.type='button'
  fetchButton.dataset.studioFetch='current'
  fetchButton.className='studio-fetch'
  fetchButton.textContent=label('快速抓取','Quick fetch')
  controls.append(select,extra.el,fetchButton)
  const pills=find('#sectionLora .tabs-wrap')
  const track=document.createElement('div')
  track.className='studio-pills'
  track.append(find('#tabsContainer'),find('#colTabs'))
  const results=document.createElement('span')
  results.className='studio-results'
  results.setAttribute('aria-live','polite')
  results.innerHTML='<b id="studioResultCount">0</b> '+label('个结果','results')
  pills.append(track,results)
  track.addEventListener('wheel', e=>{
    if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||track.scrollWidth<=track.clientWidth) return
    track.scrollLeft+=e.deltaY
    e.preventDefault()
  },{passive:false,signal:abort.signal})


  return () => { periodObserver.disconnect(); abort.abort(); observer.disconnect() }
}
