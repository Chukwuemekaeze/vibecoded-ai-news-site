function timeAgo(unix) {
  const diff = Math.floor(Date.now() / 1000) - unix;
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function rankClass(rank) {
  if (rank === 1) return 'rank-1';
  if (rank === 2) return 'rank-2';
  if (rank === 3) return 'rank-3';
  return 'rank-other';
}

function renderCard(story, delay) {
  const isHot = story.score >= 300;
  const divider = story.rank === 3
    ? '<div class="top-divider"></div>'
    : '';

  return `
    ${divider}
    <div class="story-card" style="animation-delay: ${delay}ms"
         onclick="window.open('${story.url}', '_blank')">
      <div class="rank ${rankClass(story.rank)}">${story.rank}</div>

      <div class="story-body">
        <a class="story-title" href="${story.url}" target="_blank" rel="noopener"
           onclick="event.stopPropagation()">${story.title}</a>
        <div class="story-meta">
          ${story.domain ? `<a class="domain-badge" href="${story.url}" target="_blank" rel="noopener"
            onclick="event.stopPropagation()">${story.domain}</a>` : ''}
          <span class="sep">·</span>
          <span>by ${story.by}</span>
          <span class="sep">·</span>
          <span>${timeAgo(story.time)}</span>
          <span class="sep">·</span>
          <a class="hn-link" href="${story.hn_url}" target="_blank" rel="noopener"
             onclick="event.stopPropagation()">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            ${story.comments} comments
          </a>
        </div>
      </div>

      <div class="score-col">
        <span class="score">${story.score}</span>
        <span class="score-label">points</span>
        ${isHot ? '<span class="hot-badge">🔥 Hot</span>' : ''}
      </div>
    </div>
  `;
}

async function loadNews() {
  const feed = document.getElementById('feed');
  const loader = document.getElementById('loader');
  const errorEl = document.getElementById('error');
  const statsBar = document.getElementById('stats-bar');
  const refreshBtn = document.getElementById('refresh-btn');
  const lastUpdated = document.getElementById('last-updated');

  feed.innerHTML = '';
  loader.classList.remove('hidden');
  errorEl.classList.add('hidden');
  statsBar.classList.add('hidden');
  refreshBtn.disabled = true;

  try {
    const res = await fetch('/api/news');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const stories = await res.json();

    loader.classList.add('hidden');

    if (!stories.length) {
      feed.innerHTML = '<p style="color:var(--text-muted);padding:40px 0;text-align:center">No AI stories found right now. Try refreshing.</p>';
      return;
    }

    feed.innerHTML = stories
      .map((s, i) => renderCard(s, i * 30))
      .join('');

    document.getElementById('story-count').textContent = `${stories.length} AI stories`;
    document.getElementById('top-score').textContent = `Top score: ${stories[0].score} pts`;
    statsBar.classList.remove('hidden');

    const now = new Date();
    lastUpdated.textContent = `Last updated: ${now.toLocaleTimeString()}`;
  } catch (err) {
    loader.classList.add('hidden');
    errorEl.classList.remove('hidden');
    console.error(err);
  } finally {
    refreshBtn.disabled = false;
  }
}

// Initial load
loadNews();

// Auto-refresh every 5 minutes
setInterval(loadNews, 5 * 60 * 1000);
