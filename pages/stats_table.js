// Sortable, themed movie table shared by every view on the Stats page.
//
// renderStatsView(target, { columns, values }, options) fills `target` with one framed panel:
//   - a top block (heading, view buttons, optional summary) that stays pinned while the page scrolls
//   - optional intro content that scrolls away (the per-person stats and chart)
//   - the table, whose column headers pin just under the top block
//
// options:
//   title        heading text
//   controls     DOM node placed under the heading (the view buttons)
//   summary      true to show movie count and highest/lowest/average/median rating
//   introHtml    HTML between the pinned block and the table
//   footerHtml   HTML after the panel
//   rankStyle    'best' | 'worst' | null  - add a Rank column numbered in the incoming row order
//   hideColumns  column names to leave out (e.g. ['id'])
//   initialSort  { key, dir: 'asc' | 'desc' }  - defaults to Rank when there is one
//
// Clicking a column header sorts by it; clicking again flips the direction.
// Blank cells always sort to the bottom, whichever way the column is sorted.
(function () {
    const COLUMNS = {
        rank:    { label: 'Rank',      type: 'number', firstDir: 'asc' },
        id:      { label: '#',         type: 'number', firstDir: 'asc' },
        title:   { label: 'Title',     type: 'text',   firstDir: 'asc' },
        year:    { label: 'Year',      type: 'number', firstDir: 'desc' },
        rated:   { label: 'Rated',     type: 'rated',  firstDir: 'asc' },
        pick:    { label: 'Picked By', type: 'text',   firstDir: 'asc' },
        date:    { label: 'Watched',   type: 'date',   firstDir: 'desc' },
        tyler:   { label: 'Tyler',     type: 'rating', firstDir: 'desc' },
        alexb:   { label: 'AlexB',     type: 'rating', firstDir: 'desc' },
        trevor:  { label: 'Trevor',    type: 'rating', firstDir: 'desc' },
        jordan:  { label: 'Jordan',    type: 'rating', firstDir: 'desc' },
        drew:    { label: 'Drew',      type: 'rating', firstDir: 'desc' },
        alexd:   { label: 'AlexD',     type: 'rating', firstDir: 'desc' },
        colin:   { label: 'Colin',     type: 'rating', firstDir: 'desc' },
        other:   { label: 'Other',     type: 'rating', firstDir: 'desc' },
        average: { label: 'Average',   type: 'rating', firstDir: 'desc' }
    };

    // MPAA first, then TV ratings, then unrated
    const RATED_ORDER = ['G', 'PG', 'PG13', 'R', 'NC17', 'TVY', 'TVY7', 'TVG', 'TVPG', 'TV14', 'TVMA', 'NR'];
    const RATED_LABELS = {
        PG13: 'PG-13', NC17: 'NC-17', TVY: 'TV-Y', TVY7: 'TV-Y7',
        TVG: 'TV-G', TVPG: 'TV-PG', TV14: 'TV-14', TVMA: 'TV-MA'
    };

    const RANK_CLASSES = {
        best:  ['rank-gold', 'rank-silver', 'rank-bronze'],
        worst: ['rank-worst-1', 'rank-worst-2', 'rank-worst-3']
    };

    let topBlockObserver = null;
    let onWindowResize = null;

    function columnDef(key) {
        return COLUMNS[key] || { label: key, type: 'text', firstDir: 'asc' };
    }

    function isBlank(value) {
        return value === null || value === undefined || String(value).trim() === '';
    }

    function escapeHtml(value) {
        return String(value).replace(/[&<>"']/g, ch => (
            { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
        ));
    }

    // Watch dates are stored as M/D/YYYY or MM/DD/YY
    function parseWatchDate(value) {
        const match = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(String(value).trim());
        if (!match) return null;
        let year = Number(match[3]);
        if (year < 100) year += 2000;
        return new Date(year, Number(match[1]) - 1, Number(match[2]));
    }

    function ratedCode(value) {
        return String(value).toUpperCase().replace(/[^A-Z0-9]/g, '');
    }

    // Same thresholds and colors as the home page grade pills and the stats bar chart
    function ratingGrade(value) {
        if (value >= 4) return { cls: 'grade-godlike', label: 'Godlike' };
        if (value >= 3) return { cls: 'grade-good', label: 'Good' };
        if (value >= 2) return { cls: 'grade-ok', label: 'OK' };
        if (value >= 1) return { cls: 'grade-notgood', label: 'Not Good' };
        return { cls: 'grade-ass', label: 'Ass' };
    }

    function sortValue(type, raw) {
        if (isBlank(raw)) return null;
        switch (type) {
            case 'number':
            case 'rating': {
                const n = parseFloat(raw);
                return Number.isNaN(n) ? null : n;
            }
            case 'date': {
                const date = parseWatchDate(raw);
                return date ? date.getTime() : null;
            }
            case 'rated': {
                const index = RATED_ORDER.indexOf(ratedCode(raw));
                return index === -1 ? RATED_ORDER.length : index;
            }
            default:
                return String(raw).trim();
        }
    }

    function sortRows(rows, sort) {
        const type = columnDef(sort.key).type;
        const direction = sort.dir === 'asc' ? 1 : -1;
        return rows
            .map(row => ({ row, value: sortValue(type, row[sort.key]) }))
            .sort((a, b) => {
                if (a.value === null || b.value === null) {
                    if (a.value === b.value) return a.row._index - b.row._index;
                    return a.value === null ? 1 : -1;
                }
                const diff = type === 'text'
                    ? a.value.localeCompare(b.value, undefined, { sensitivity: 'base', numeric: true })
                    : a.value - b.value;
                return diff * direction || a.row._index - b.row._index;
            })
            .map(entry => entry.row);
    }

    function formatCell(key, raw, rankStyle) {
        if (isBlank(raw)) return '<span class="cell-empty">–</span>';
        const type = columnDef(key).type;

        if (key === 'rank') {
            const cls = (RANK_CLASSES[rankStyle] || [])[raw - 1] || '';
            return `<span class="rank-badge ${cls}">${raw}</span>`;
        }
        if (key === 'average') {
            const value = parseFloat(raw);
            const grade = ratingGrade(value);
            return `<span class="avg-pill ${grade.cls}" title="${grade.label}">${value.toFixed(2)}</span>`;
        }
        if (key === 'pick') {
            return `<span class="pick-chip">${escapeHtml(String(raw).trim())}</span>`;
        }
        if (type === 'rated') {
            const code = ratedCode(raw);
            return `<span class="rated-badge">${escapeHtml(RATED_LABELS[code] || code)}</span>`;
        }
        if (type === 'date') {
            const date = parseWatchDate(raw);
            return date
                ? `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`
                : escapeHtml(raw);
        }
        return escapeHtml(String(raw).trim());
    }

    function summaryHtml(rows) {
        const averages = rows
            .map(row => parseFloat(row.average))
            .filter(value => !Number.isNaN(value))
            .sort((a, b) => a - b);
        if (averages.length === 0) return '';

        const middle = Math.floor(averages.length / 2);
        const median = averages.length % 2 === 0
            ? (averages[middle - 1] + averages[middle]) / 2
            : averages[middle];
        const mean = averages.reduce((sum, value) => sum + value, 0) / averages.length;

        const tiles = [
            ['Movies', rows.length],
            ['Highest', averages[averages.length - 1].toFixed(2)],
            ['Lowest', averages[0].toFixed(2)],
            ['Average', mean.toFixed(2)],
            ['Median', median.toFixed(2)]
        ];
        return `<div class="stats-summary">${tiles.map(([label, value]) => `
            <div class="stat-tile">
                <div class="stat-label">${label}</div>
                <div class="stat-value">${value}</div>
            </div>`).join('')}
        </div>`;
    }

    function renderStatsView(target, result, options = {}) {
        const {
            title = '', controls = null, summary = false, introHtml = '', footerHtml = '',
            rankStyle = null, hideColumns = [], initialSort = null
        } = options;

        const rows = result.values.map((values, index) => {
            const row = { _index: index };
            result.columns.forEach((col, i) => { row[col] = values[i]; });
            if (rankStyle) row.rank = index + 1;
            return row;
        });

        // Drop hidden columns, and member rating columns with no ratings in this view
        const columns = (rankStyle ? ['rank'] : []).concat(result.columns)
            .filter(col => !hideColumns.includes(col))
            .filter(col => col === 'average'
                || columnDef(col).type !== 'rating'
                || rows.some(row => !isBlank(row[col])));

        let sort = initialSort || (rankStyle ? { key: 'rank', dir: 'asc' } : null);

        target.innerHTML = `
            <div class="stats-panel">
                <div class="stats-top">
                    <h2 class="stats-title">${escapeHtml(title)}</h2>
                    <div class="stats-controls"></div>
                    ${summary ? summaryHtml(rows) : ''}
                </div>
                ${introHtml ? `<div class="stats-intro">${introHtml}</div>` : ''}
                <div class="stats-table-wrap">
                    <table class="stats-table">
                        <thead><tr>${columns.map(col => `
                            <th class="col-${col}" data-key="${col}" scope="col">
                                <button type="button" class="stats-sort-btn" title="Sort by ${columnDef(col).label}">
                                    ${columnDef(col).label}<i class="fa fa-sort" aria-hidden="true"></i>
                                </button>
                            </th>`).join('')}
                        </tr></thead>
                        <tbody></tbody>
                    </table>
                </div>
            </div>
            ${footerHtml}`;

        const panel = target.querySelector('.stats-panel');
        const topBlock = panel.querySelector('.stats-top');
        const tableWrap = panel.querySelector('.stats-table-wrap');
        const table = panel.querySelector('.stats-table');
        const tbody = panel.querySelector('tbody');
        const headers = panel.querySelectorAll('th');

        if (controls) panel.querySelector('.stats-controls').appendChild(controls);

        // Pin the top block (and the column headers just below it) to the top of the window
        // while the page scrolls - but only when the whole table fits across the window and
        // the pinned part leaves at least half the screen for rows. Otherwise the table keeps
        // scrolling inside its frame, which also handles sideways scrolling on phones.
        function updateLayout() {
            const topHeight = topBlock.offsetHeight;
            panel.style.setProperty('--stats-top-height', `${topHeight}px`);
            // offsetWidth includes the frame's own scrollbar, which pinned mode doesn't have
            const fitsAcross = table.offsetWidth <= tableWrap.offsetWidth;
            const leavesRoom = topHeight <= window.innerHeight * 0.5;
            panel.classList.toggle('is-pinned', fitsAcross && leavesRoom);
        }

        if (topBlockObserver) topBlockObserver.disconnect();
        if (window.ResizeObserver) {
            topBlockObserver = new ResizeObserver(updateLayout);
            topBlockObserver.observe(topBlock);
        }
        if (onWindowResize) window.removeEventListener('resize', onWindowResize);
        onWindowResize = updateLayout;
        window.addEventListener('resize', onWindowResize);

        function paint() {
            const ordered = sort ? sortRows(rows, sort) : rows;
            tbody.innerHTML = ordered.map(row => `<tr>${columns.map(col =>
                `<td class="col-${col}">${formatCell(col, row[col], rankStyle)}</td>`
            ).join('')}</tr>`).join('');

            headers.forEach(th => {
                const icon = th.querySelector('.fa');
                if (sort && th.dataset.key === sort.key) {
                    th.setAttribute('aria-sort', sort.dir === 'asc' ? 'ascending' : 'descending');
                    icon.className = `fa ${sort.dir === 'asc' ? 'fa-sort-asc' : 'fa-sort-desc'}`;
                } else {
                    th.removeAttribute('aria-sort');
                    icon.className = 'fa fa-sort';
                }
            });
        }

        panel.querySelector('thead').addEventListener('click', event => {
            const th = event.target.closest('th');
            if (!th) return;
            const key = th.dataset.key;
            sort = sort && sort.key === key
                ? { key, dir: sort.dir === 'asc' ? 'desc' : 'asc' }
                : { key, dir: columnDef(key).firstDir };
            paint();
        });

        paint();
        updateLayout();
    }

    window.renderStatsView = renderStatsView;
})();
