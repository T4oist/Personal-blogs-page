import { getReadSlugs } from './explore';

interface StarNodeData {
  index: number;
  code: string;
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  date: string;
  category: string;
  tags: string[];
  topics: string[];
  searchText: string;
  x: number;
  y: number;
}

interface StarEdgeData {
  from: string;
  to: string;
  kind: 'tag' | 'category';
  shared: string[];
}

export function setupStarMap(signal: AbortSignal) {
  const root = document.querySelector<HTMLElement>('[data-starmap-graph]');
  if (!root) return;

  const parsed: { nodes: StarNodeData[]; edges: StarEdgeData[] } = JSON.parse(root.dataset.starmapGraph || '{"nodes":[],"edges":[]}');
  const nodeBySlug = new Map(parsed.nodes.map(n => [n.slug, n]));

  const svgNodes = Array.from(root.querySelectorAll<SVGGElement>('[data-star-node]'));
  const svgEdges = Array.from(root.querySelectorAll<SVGPathElement>('[data-edge-from]'));
  const topicButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-map-topic]'));
  const customTopicBtn = root.querySelector<HTMLButtonElement>('[data-custom-topic]');
  const queryInput = root.querySelector<HTMLInputElement>('[data-map-query]');
  const unreadBtn = root.querySelector<HTMLButtonElement>('[data-map-unread]');
  const resetButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-starmap-reset]'));
  const indexItems = Array.from(root.querySelectorAll<HTMLLIElement>('[data-index-item]'));
  const indexButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-select-star]'));
  const statusEl = root.querySelector<HTMLElement>('[data-starmap-status]');
  const indexCountEl = root.querySelector<HTMLElement>('[data-obs-index-count]');
  const detailEl = root.querySelector<HTMLElement>('[data-obs-detail]');
  const emptyEl = root.querySelector<HTMLElement>('[data-obs-empty]');
  const relatedWrap = root.querySelector<HTMLElement>('[data-obs-related]');
  const relatedList = root.querySelector<HTMLElement>('[data-related-list]');

  const params = new URLSearchParams(location.search);
  let activeTopic = params.get('tag') || 'all';
  let unreadOnly = params.get('unread') === '1';
  if (queryInput) queryInput.value = params.get('q') || '';
  let activeSlug = parsed.nodes[0]?.slug || '';
  let hoveredSlug: string | null = null;

  const getNeighbors = (slug: string) => {
    const neighbors = new Map<string, string[]>();
    for (const edge of parsed.edges) {
      if (edge.from === slug) neighbors.set(edge.to, edge.shared);
      else if (edge.to === slug) neighbors.set(edge.from, edge.shared);
    }
    return neighbors;
  };

  const syncReadMarkers = () => {
    const read = getReadSlugs();
    svgNodes.forEach(el => {
      const slug = el.dataset.starNode || '';
      el.classList.toggle('is-read', read.has(slug));
    });
    indexButtons.forEach(btn => {
      const slug = btn.dataset.selectStar || '';
      const isRead = read.has(slug);
      btn.classList.toggle('is-read', isRead);
      const dot = btn.querySelector<HTMLElement>('[data-index-read-dot]');
      if (dot) dot.textContent = isRead ? '✦' : '○';
    });
    if (detailEl && activeSlug) {
      const readBadge = detailEl.querySelector<HTMLElement>('[data-detail-read]');
      if (readBadge) readBadge.hidden = !read.has(activeSlug);
    }
  };

  const renderDetail = (slug: string) => {
    const node = nodeBySlug.get(slug);
    if (!node || !detailEl) return;
    const read = getReadSlugs();
    detailEl.querySelector('[data-detail-code]')!.textContent = `#${node.code}`;
    detailEl.querySelector('[data-detail-cat]')!.textContent = node.category;
    detailEl.querySelector('[data-detail-date]')!.textContent = node.date;
    detailEl.querySelector('[data-detail-title]')!.textContent = node.title;
    detailEl.querySelector('[data-detail-desc]')!.textContent = node.description;
    const readBadge = detailEl.querySelector<HTMLElement>('[data-detail-read]');
    if (readBadge) readBadge.hidden = !read.has(node.slug);
    const link = detailEl.querySelector<HTMLAnchorElement>('[data-detail-link]');
    if (link) link.href = `/blog/${node.slug}`;

    const tagsEl = detailEl.querySelector<HTMLElement>('[data-detail-tags]');
    if (tagsEl) {
      tagsEl.textContent = '';
      node.tags.forEach(tag => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'obs-tag-link';
        btn.textContent = `#${tag}`;
        btn.addEventListener('click', () => {
          activeTopic = activeTopic === tag ? 'all' : tag;
          render(true);
        }, { signal });
        tagsEl.append(btn);
      });
    }

    if (relatedWrap && relatedList) {
      const neighbors = getNeighbors(node.slug);
      relatedList.textContent = '';
      const entries = [...neighbors.entries()]
        .map(([nSlug, shared]) => ({ node: nodeBySlug.get(nSlug), shared }))
        .filter((e): e is { node: StarNodeData; shared: string[] } => Boolean(e.node))
        .slice(0, 4);

      relatedWrap.hidden = entries.length === 0;
      entries.forEach(({ node: target, shared }) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'obs-related-chip';
        btn.textContent = `${target.code} ${target.shortTitle}`;
        btn.title = `关联：${shared.join(' / ')}`;
        btn.addEventListener('click', () => {
          activeSlug = target.slug;
          render(false);
        }, { signal });
        relatedList.append(btn);
      });
    }
  };

  const render = (syncUrl = false) => {
    const read = getReadSlugs();
    const terms = (queryInput?.value || '').trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);

    const matchedSlugs = new Set<string>();
    parsed.nodes.forEach(node => {
      const topicOk = activeTopic === 'all' || node.topics.includes(activeTopic);
      const queryOk = terms.every(term => node.searchText.includes(term));
      const unreadOk = !unreadOnly || !read.has(node.slug);
      if (topicOk && queryOk && unreadOk) matchedSlugs.add(node.slug);
    });

    if (matchedSlugs.size > 0 && !matchedSlugs.has(activeSlug)) {
      activeSlug = [...matchedSlugs][0];
    }

    const focusSlug = hoveredSlug && matchedSlugs.has(hoveredSlug) ? hoveredSlug : activeSlug;
    const neighbors = getNeighbors(focusSlug);

    svgNodes.forEach(el => {
      const slug = el.dataset.starNode || '';
      const matched = matchedSlugs.has(slug);
      const isActive = matched && slug === activeSlug;
      const isFocus = matched && slug === focusSlug;
      const isNeighbor = matched && neighbors.has(slug);
      el.classList.toggle('is-active', isActive);
      el.classList.toggle('is-focus', isFocus);
      el.classList.toggle('is-neighbor', isNeighbor);
      el.classList.toggle('is-dim', !matched || (Boolean(hoveredSlug) && !isFocus && !isNeighbor));
    });

    svgEdges.forEach(edge => {
      const from = edge.dataset.edgeFrom || '';
      const to = edge.dataset.edgeTo || '';
      const inSet = matchedSlugs.has(from) && matchedSlugs.has(to);
      const touchesFocus = from === focusSlug || to === focusSlug;
      edge.classList.toggle('is-lit', inSet && touchesFocus);
      edge.classList.toggle('is-dim', !inSet || !touchesFocus);
    });

    const isKnownPill = topicButtons.some(btn => btn.dataset.mapTopic === activeTopic);
    topicButtons.forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.mapTopic === activeTopic));
    });
    if (customTopicBtn) {
      const showCustom = activeTopic !== 'all' && !isKnownPill;
      customTopicBtn.hidden = !showCustom;
      if (showCustom) customTopicBtn.textContent = `#${activeTopic} ×`;
    }
    unreadBtn?.setAttribute('aria-pressed', String(unreadOnly));

    indexItems.forEach(item => {
      const slug = item.dataset.indexItem || '';
      item.hidden = !matchedSlugs.has(slug);
    });
    indexButtons.forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.selectStar === activeSlug && matchedSlugs.has(activeSlug));
    });

    if (detailEl) detailEl.hidden = matchedSlugs.size === 0;
    if (emptyEl) emptyEl.hidden = matchedSlugs.size > 0;
    if (matchedSlugs.size > 0) renderDetail(activeSlug);

    if (indexCountEl) indexCountEl.textContent = `${matchedSlugs.size} / ${parsed.nodes.length}`;
    if (statusEl) {
      statusEl.textContent = activeTopic === 'all' && !terms.length && !unreadOnly
        ? `${parsed.nodes.length} STARS · ${parsed.edges.length} LINKS`
        : `${matchedSlugs.size} / ${parsed.nodes.length} MATCHED`;
    }

    syncReadMarkers();

    if (syncUrl) {
      const url = new URL(location.href);
      activeTopic === 'all' ? url.searchParams.delete('tag') : url.searchParams.set('tag', activeTopic);
      queryInput?.value ? url.searchParams.set('q', queryInput.value) : url.searchParams.delete('q');
      unreadOnly ? url.searchParams.set('unread', '1') : url.searchParams.delete('unread');
      history.replaceState(history.state, '', url);
    }
  };

  svgNodes.forEach(el => {
    const slug = el.dataset.starNode || '';
    el.addEventListener('pointerenter', () => { hoveredSlug = slug; render(false); }, { signal });
    el.addEventListener('pointerleave', () => { hoveredSlug = null; render(false); }, { signal });
    el.addEventListener('click', () => { activeSlug = slug; render(false); }, { signal });
    el.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        activeSlug = slug;
        render(false);
      }
    }, { signal });
  });

  indexButtons.forEach(btn => {
    const slug = btn.dataset.selectStar || '';
    btn.addEventListener('pointerenter', () => { hoveredSlug = slug; render(false); }, { signal });
    btn.addEventListener('pointerleave', () => { hoveredSlug = null; render(false); }, { signal });
    btn.addEventListener('click', () => { activeSlug = slug; render(false); }, { signal });
  });

  topicButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      activeTopic = btn.dataset.mapTopic || 'all';
      render(true);
    }, { signal });
  });

  customTopicBtn?.addEventListener('click', () => {
    activeTopic = 'all';
    render(true);
  }, { signal });

  queryInput?.addEventListener('input', () => render(true), { signal });
  unreadBtn?.addEventListener('click', () => { unreadOnly = !unreadOnly; render(true); }, { signal });

  resetButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      activeTopic = 'all';
      unreadOnly = false;
      hoveredSlug = null;
      if (queryInput) queryInput.value = '';
      activeSlug = parsed.nodes[0]?.slug || '';
      render(true);
    }, { signal });
  });

  window.addEventListener('read-state-change', () => render(false), { signal });

  render(false);
}
