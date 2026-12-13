// Movie Buttons Manager - Handles all movie filter buttons
// This replaces the individual button files (drew_picks.js, tyler_picks.js, top_movies.js, worst_movies.js, nic_picks.js)

// Button configuration
const BUTTON_CONFIG = [
    // Row 1: Main buttons
    {
        row: 1,
        id: 'topMoviesBtn',
        text: '🏆 Show Top 25 Movies',
        onClick: 'loadTopMovies'
    },
    {
        row: 1,
        id: 'bottomMoviesBtn',
        text: '💩 Show Bottom 25 Movies',
        onClick: 'loadBottomMovies'
    },
    {
        row: 1,
        id: 'nicPicksBtn',
        text: '✨ Nick Cage Movies',
        onClick: 'loadNicPicks'
    },
    // Row 2: Individual picker buttons
    {
        row: 2,
        id: 'drewPicksBtn',
        text: '🎬 Drew\'s Picks',
        onClick: 'loadDrewPicks'
    },
    {
        row: 2,
        id: 'tylerPicksBtn',
        text: '🎬 Tyler\'s Picks',
        onClick: 'loadTylerPicks'
    },
    {
        row: 2,
        id: 'trevorPicksBtn',
        text: '🎬 Trevor\'s Picks',
        onClick: 'loadTrevorPicks'
    },
    {
        row: 2,
        id: 'jordanPicksBtn',
        text: '🎬 Jordan\'s Picks',
        onClick: 'loadJordanPicks'
    },
    {
        row: 2,
        id: 'alexbPicksBtn',
        text: '🎬 AlexB\'s Picks',
        onClick: 'loadAlexBPicks'
    },
    {
        row: 2,
        id: 'colinPicksBtn',
        text: '🎬 Colin\'s Picks',
        onClick: 'loadColinPicks'
    }
];

// Helper function to calculate median
function calculateMedian(numbers) {
    const sorted = numbers.slice().sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    
    if (sorted.length % 2 === 0) {
        return ((sorted[middle - 1] + sorted[middle]) / 2).toFixed(2);
    } else {
        return sorted[middle].toFixed(2);
    }
}

// Function to generate the corrected average calculation SQL
// Function to generate the corrected average calculation SQL
function getAverageSQL(tableName, whereClause = '', orderBy = 'average DESC', limit = '') {
    return `
        SELECT 
            id,
            title,
            year,
            rated,
            pick,
            date,
            tyler,
            alexb,
            trevor,
            jordan,
            drew,
            alexd,
            colin,
            other,
            CASE 
                WHEN (
                    (CASE WHEN tyler IS NOT NULL AND TRIM(tyler) != '' THEN 1 ELSE 0 END) +
                    (CASE WHEN alexb IS NOT NULL AND TRIM(alexb) != '' THEN 1 ELSE 0 END) +
                    (CASE WHEN trevor IS NOT NULL AND TRIM(trevor) != '' THEN 1 ELSE 0 END) +
                    (CASE WHEN jordan IS NOT NULL AND TRIM(jordan) != '' THEN 1 ELSE 0 END) +
                    (CASE WHEN drew IS NOT NULL AND TRIM(drew) != '' THEN 1 ELSE 0 END) +
                    (CASE WHEN alexd IS NOT NULL AND TRIM(alexd) != '' THEN 1 ELSE 0 END) +
                    (CASE WHEN colin IS NOT NULL AND TRIM(colin) != '' THEN 1 ELSE 0 END) +
                    (CASE WHEN other IS NOT NULL AND TRIM(other) != '' THEN 1 ELSE 0 END)
                ) > 0 
                THEN ROUND(
                    (
                        (CASE WHEN tyler IS NOT NULL AND TRIM(tyler) != '' THEN CAST(tyler AS REAL) ELSE 0 END) +
                        (CASE WHEN alexb IS NOT NULL AND TRIM(alexb) != '' THEN CAST(alexb AS REAL) ELSE 0 END) +
                        (CASE WHEN trevor IS NOT NULL AND TRIM(trevor) != '' THEN CAST(trevor AS REAL) ELSE 0 END) +
                        (CASE WHEN jordan IS NOT NULL AND TRIM(jordan) != '' THEN CAST(jordan AS REAL) ELSE 0 END) +
                        (CASE WHEN drew IS NOT NULL AND TRIM(drew) != '' THEN CAST(drew AS REAL) ELSE 0 END) +
                        (CASE WHEN alexd IS NOT NULL AND TRIM(alexd) != '' THEN CAST(alexd AS REAL) ELSE 0 END) +
                        (CASE WHEN colin IS NOT NULL AND TRIM(colin) != '' THEN CAST(colin AS REAL) ELSE 0 END) +
                        (CASE WHEN other IS NOT NULL AND TRIM(other) != '' THEN CAST(other AS REAL) ELSE 0 END)
                    ) / (
                        (CASE WHEN tyler IS NOT NULL AND TRIM(tyler) != '' THEN 1 ELSE 0 END) +
                        (CASE WHEN alexb IS NOT NULL AND TRIM(alexb) != '' THEN 1 ELSE 0 END) +
                        (CASE WHEN trevor IS NOT NULL AND TRIM(trevor) != '' THEN 1 ELSE 0 END) +
                        (CASE WHEN jordan IS NOT NULL AND TRIM(jordan) != '' THEN 1 ELSE 0 END) +
                        (CASE WHEN drew IS NOT NULL AND TRIM(drew) != '' THEN 1 ELSE 0 END) +
                        (CASE WHEN alexd IS NOT NULL AND TRIM(alexd) != '' THEN 1 ELSE 0 END) +
                        (CASE WHEN colin IS NOT NULL AND TRIM(colin) != '' THEN 1 ELSE 0 END) +
                        (CASE WHEN other IS NOT NULL AND TRIM(other) != '' THEN 1 ELSE 0 END)
                    ), 2
                )
                ELSE NULL
            END as average
        FROM ${tableName}
        ${whereClause ? 'WHERE ' + whereClause : ''}
        ORDER BY ${orderBy}
        ${limit ? 'LIMIT ' + limit : ''}
    `;
}

// Build the two rows of view buttons; each view places them at the top of its panel
function buildMovieButtons() {
    const container = document.createElement('div');
    container.className = 'movie-buttons';

    [1, 2].forEach(rowNumber => {
        const row = document.createElement('div');
        row.className = 'movie-buttons-row';
        BUTTON_CONFIG
            .filter(config => config.row === rowNumber)
            .forEach(config => row.appendChild(createButton(config)));
        container.appendChild(row);
    });

    return container;
}

const SHOW_ALL_BUTTON_HTML =
    '<div class="show-all-row"><button onclick="loadTable()" class="theme-btn theme-btn-alt">Show All Movies</button></div>';

// Function to create individual button
function createButton(config) {
    const button = document.createElement('button');
    button.id = config.id;
    button.innerHTML = config.text;
    
    // Styling and hover live in pages.css: row 1 uses the goldenrod
    // primary style, the per-person row the burnt-orange secondary style
    button.className = config.row === 1
        ? 'theme-btn filter-btn'
        : 'theme-btn theme-btn-alt filter-btn';

    // Click handler
    button.onclick = () => {
        // Call the appropriate function based on onClick property
        if (window[config.onClick]) {
            window[config.onClick]();
        } else {
            console.warn(`Function ${config.onClick} not found`);
        }
    };
    
    return button;
}

// =====================================
// TOP MOVIES FUNCTIONALITY
// =====================================

// Function to load top 25 movies by average rating
async function loadTopMovies() {
    const tableName = DEFAULT_TABLE;
    
    document.getElementById('results').innerHTML = '<p>Loading top movies...</p>';
    
    // Load database if not already loaded
    if (!db) {
        const loaded = await loadDatabase(DEFAULT_DB_PATH);
        if (!loaded) return;
    }
    
    try {
        // Query the table for top 25 movies sorted by average (high to low)
        const results = db.exec(getAverageSQL(tableName, '', 'average DESC', '25'));
        
        if (results.length === 0) {
            document.getElementById('results').innerHTML = 
                `<div class="error">No rated movies found in table: ${tableName}</div>`;
            return;
        }
        
        displayTopMoviesTable(results[0], tableName);
        
    } catch (error) {
        document.getElementById('results').innerHTML = 
            `<div class="error">Error querying top movies: ${error.message}</div>`;
    }
}

function displayTopMoviesTable(result, tableName) {
    renderStatsView(document.getElementById('results'), result, {
        title: '🏆 Top 25 Movies by Average Rating',
        controls: buildMovieButtons(),
        summary: true,
        rankStyle: 'best',
        hideColumns: ['id'],
        footerHtml: SHOW_ALL_BUTTON_HTML
    });
}

// =====================================
// BOTTOM MOVIES FUNCTIONALITY
// =====================================

// Function to load bottom 25 movies by average rating
async function loadBottomMovies() {
    const tableName = DEFAULT_TABLE;
    
    document.getElementById('results').innerHTML = '<p>Loading bottom movies...</p>';
    
    // Load database if not already loaded
    if (!db) {
        const loaded = await loadDatabase(DEFAULT_DB_PATH);
        if (!loaded) return;
    }
    
    try {
        // Query the table for bottom 25 movies sorted by average (low to high)
        const results = db.exec(getAverageSQL(tableName, '', 'average ASC', '25'));
        
        if (results.length === 0) {
            document.getElementById('results').innerHTML = 
                `<div class="error">No rated movies found in table: ${tableName}</div>`;
            return;
        }
        
        displayBottomMoviesTable(results[0], tableName);
        
    } catch (error) {
        document.getElementById('results').innerHTML = 
            `<div class="error">Error querying bottom movies: ${error.message}</div>`;
    }
}

function displayBottomMoviesTable(result, tableName) {
    renderStatsView(document.getElementById('results'), result, {
        title: '💩 Bottom 25 Movies by Average Rating',
        controls: buildMovieButtons(),
        summary: true,
        rankStyle: 'worst',
        hideColumns: ['id'],
        footerHtml: SHOW_ALL_BUTTON_HTML
    });
}

// =====================================
// NIC CAGE MOVIES FUNCTIONALITY
// =====================================

// Function to load movies where Nic's pick is "Y"
async function loadNicPicks() {
    const tableName = DEFAULT_TABLE;
    
    document.getElementById('results').innerHTML = '<p>Loading Nic Cage Movies...</p>';
    
    // Load database if not already loaded
    if (!db) {
        const loaded = await loadDatabase(DEFAULT_DB_PATH);
        if (!loaded) return;
    }
    
    try {
        // Query the table for movies where "nic" column is "Y", sorted by average (high to low)
        const results = db.exec(getAverageSQL(tableName, "UPPER(nic) = 'Y'", 'average DESC', ''));
        
        if (results.length === 0) {
            document.getElementById('results').innerHTML = 
                `<div class="error">No movies found where Nic's pick is "Y" in table: ${tableName}</div>`;
            return;
        }
        
        displayNicPicksTable(results[0], tableName);
        
    } catch (error) {
        document.getElementById('results').innerHTML = 
            `<div class="error">Error querying Nic's picks: ${error.message}</div>`;
    }
}

function displayNicPicksTable(result, tableName) {
    renderStatsView(document.getElementById('results'), result, {
        title: '✨ Nick\'s Movie Picks',
        controls: buildMovieButtons(),
        summary: true,
        rankStyle: 'best',
        hideColumns: ['id'],
        footerHtml: SHOW_ALL_BUTTON_HTML
    });
}

// Individual picker functions (you'll need to implement these based on your existing code)

async function loadDrewPicks() {
    await loadPersonPicks('Drew', 'Drew\'s Movie Picks', 'Drewolas Cage movies');
}

async function loadTylerPicks() {
    await loadPersonPicks('Tyler', 'Tyler\'s Movie Picks', 'Tylerolas Cage movies');
}

async function loadTrevorPicks() {
    await loadPersonPicks('Trevor', 'Trevor\'s Movie Picks', 'Trevorolas Cage movies');
}

async function loadJordanPicks() {
    await loadPersonPicks('Jordan', 'Jordan\'s Movie Picks', 'Jordanolas Cage movies');
}

async function loadAlexBPicks() {
    await loadPersonPicks('Alex', 'AlexB\'s Movie Picks', 'AlexBolas Cage movies');
}

async function loadColinPicks() {
    await loadPersonPicks('Colin', 'Colin\'s Movie Picks', 'ColinBolas Cage movies');
}

// Generic function to load picks for any person
async function loadPersonPicks(personName, title, subtitle) {
    const tableName = DEFAULT_TABLE;

    document.getElementById('results').innerHTML = `<p>Loading ${personName} movies...</p>`;

    // Load database if not already loaded
    if (!db) {
        const loaded = await loadDatabase(DEFAULT_DB_PATH);
        if (!loaded) return;
    }

    try {
        // Query the table for movies where pick column matches the person
        const results = db.exec(getAverageSQL(tableName, `pick = '${personName}'`, 'average DESC', ''));

        if (results.length === 0) {
            document.getElementById('results').innerHTML =
                `<div class="error">No movies found where ${personName}'s pick is selected in table: ${tableName}</div>`;
            return;
        }

        // Query count of Nic Movies picked by this person
        let nicMoviesCount = 0;
        const nicResults = db.exec(`SELECT COUNT(*) FROM ${tableName} WHERE pick = '${personName}' AND UPPER(nic) = 'Y'`);
        if (nicResults.length > 0 && nicResults[0].values.length > 0) {
            nicMoviesCount = nicResults[0].values[0][0] || 0;
        }

        displayPersonPicksTable(personName, results[0], title, subtitle, nicMoviesCount);

    } catch (error) {
        document.getElementById('results').innerHTML =
            `<div class="error">Error querying ${personName}'s picks: ${error.message}</div>`;
    }
}

// Fixed displayPersonPicksTable function with stats on left and bar graph on right
// Fixed displayPersonPicksTable function with smaller stats container
function displayPersonPicksTable(personName, result, title, subtitle, nicMoviesCount = 0) {
    const { columns, values } = result;

    // Subtitle, stats and chart sit between the pinned heading/buttons and the table
    let html = `<p style="color: #ccc; text-align: center; margin: 0 0 20px;">${subtitle} (${values.length} movies) - sorted by average rating</p>`;
    
    // Add summary statistics and bar graph side by side
    if (values.length > 0) {
        const averages = values.map(row => row[row.length - 1]).filter(avg => avg !== null);
        if (averages.length > 0) {
            const highestRating = Math.max(...averages);
            const lowestRating = Math.min(...averages);
            const overallAverage = (averages.reduce((sum, avg) => sum + avg, 0) / averages.length).toFixed(2);
            const medianRating = calculateMedian(averages);
            
            // Create container for stats and chart side by side
            html += '<div style="display: flex; margin: 20px 0; gap: 20px; align-items: stretch;">';
            
            // Left side - Statistics (MADE SMALLER)
            html += '<div style="flex: 0 0 200px; color: #ccc; background-color: #333; padding: 15px; border-radius: 5px;">';
            html += `<h3 style="margin-top: 0; color: white; font-size: 16px;">📊 ${personName}\'s Stats</h3>`;
            html += `<p style="margin: 8px 0; font-size: 14px;"><strong>Movies:</strong> ${values.length}</p>`;
            html += `<p style="margin: 8px 0; font-size: 14px;"><strong>Highest:</strong> ${highestRating}</p>`;
            html += `<p style="margin: 8px 0; font-size: 14px;"><strong>Lowest:</strong> ${lowestRating}</p>`;
            html += `<p style="margin: 8px 0; font-size: 14px;"><strong>Average:</strong> ${overallAverage}</p>`;
            html += `<p style="margin: 8px 0; font-size: 14px;"><strong>Median:</strong> ${medianRating}</p>`;
            html += `<p style="margin: 8px 0; font-size: 14px;"><strong>Nic Movies:</strong> ${nicMoviesCount}</p>`;
            html += '</div>';
            
            // Right side - Bar Chart (TAKES UP REMAINING SPACE)
            html += '<div style="flex: 1; background-color: #333; padding: 15px; border-radius: 5px; min-height: 200px;">';
            html += `<h3 style="margin-top: 0; color: white; text-align: center;">📈 ${personName}\'s Movie Picks (Chronological Order)</h3>`;
            
            // Process data for chart - movies in chronological order (by id)
            const movieData = [];
            values.forEach((row, index) => {
                const idIndex = columns.indexOf('id');
                const titleIndex = columns.indexOf('title');
                const averageIndex = row.length - 1; // average is last column
                const id = idIndex !== -1 ? row[idIndex] : index + 1;
                const title = titleIndex !== -1 ? row[titleIndex] : `Movie ${index + 1}`;
                const average = row[averageIndex];
                
                if (average !== null) {
                    movieData.push({
                        id: id,
                        title: title,
                        average: parseFloat(average).toFixed(2),
                        tableRank: index + 1 // Keep track of table ranking
                    });
                }
            });

            // Sort by id for chronological order in chart
            movieData.sort((a, b) => a.id - b.id);

            // Create bar chart
            if (movieData.length > 0) {
                const maxRating = 5; // Fixed max rating of 5
                const chartHeight = 120;
                
                html += '<div style="display: flex; align-items: end; justify-content: center; height: ' + chartHeight + 'px; margin: 20px 0; border-bottom: 2px solid #666; position: relative; overflow-x: auto; padding: 0 10px;">';
                
                movieData.forEach((data, index) => {
                    // Minimum bar height of 1px
                    const barHeight = Math.max(1, (parseFloat(data.average) / maxRating) * chartHeight * 0.8);
                    const barColor = parseFloat(data.average) >= 4.00 ? '#9400d3' :
                                parseFloat(data.average) >= 3.00 ? '#4CAF50' :
                                parseFloat(data.average) >= 2.00 ? '#FFC107' :
                                parseFloat(data.average) >= 1.00 ? '#F44336' : '#964B00' ;
                    
                    html += '<div style="display: flex; flex-direction: column; align-items: center; margin: 0 2px; min-width: 25px;">';
                    
                    // Rating label on top of bar
                    html += `<div style="color: white; font-size: 10px; margin-bottom: 3px; font-weight: bold;">${data.average}</div>`;
                    
                    // Bar
                    html += `<div style="
                        width: 20px; 
                        height: ${barHeight}px; 
                        background-color: ${barColor}; 
                        border-radius: 2px 2px 0 0;
                        position: relative;
                        transition: opacity 0.3s ease;
                        cursor: pointer;
                    " title="${data.title} - Rating: ${data.average}/5"></div>`;
                    
                    // Rank label
                    html += `<div style="color: #ccc; font-size: 9px; margin-top: 3px;">#${data.tableRank}</div>`;
                    
                    html += '</div>';
                });
                
                html += '</div>';
                
                // Legend
                html += '<div style="display: flex; justify-content: center; gap: 15px; margin-top: 10px; font-size: 11px;">';
                html += '<div style="display: flex; align-items: center; gap: 5px;"><div style="width: 12px; height: 12px; background-color: #9400d3; border-radius: 2px;"></div><span style="color: #ccc;">Godlike (4.00+)</span></div>';
                html += '<div style="display: flex; align-items: center; gap: 5px;"><div style="width: 12px; height: 12px; background-color: #4CAF50; border-radius: 2px;"></div><span style="color: #ccc;">Good (3.00-3.99)</span></div>';
                html += '<div style="display: flex; align-items: center; gap: 5px;"><div style="width: 12px; height: 12px; background-color: #FFC107; border-radius: 2px;"></div><span style="color: #ccc;">OK (2.00-2.99)</span></div>';
                html += '<div style="display: flex; align-items: center; gap: 5px;"><div style="width: 12px; height: 12px; background-color: #F44336; border-radius: 2px;"></div><span style="color: #ccc;">Not Good (1.00-1.99)</span></div>';
                html += '<div style="display: flex; align-items: center; gap: 5px;"><div style="width: 12px; height: 12px; background-color: #964B00; border-radius: 2px;"></div><span style="color: #ccc;">Ass (<1.00)</span></div>';
                html += '</div>';
            } else {
                html += '<div style="color: #999; text-align: center; margin: 40px 0;">No date data available for chart</div>';
            }
            
            html += '</div>'; // Close chart container
            html += '</div>'; // Close flex container
        }
    }

    renderStatsView(document.getElementById('results'), result, {
        title,
        controls: buildMovieButtons(),
        introHtml: html,
        rankStyle: 'best',
        hideColumns: ['id'],
        footerHtml: SHOW_ALL_BUTTON_HTML
    });
}
