# db-viewer

SQLite DB viewer with interactive charts.

## Features

- **Upload** any `.db` / `.sqlite` / `.sqlite3` file through the browser
- **Browse tables** — every table in the uploaded database is listed automatically
- **Plot charts** — pick a table, choose X and Y columns, select a chart type (bar, line, pie, doughnut), and visualise the data instantly

## Quick start

```bash
# Install dependencies
npm install

# (Optional) seed the uploads/ folder with a demo database
npm run seed

# Start the server
npm start
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

## Running tests

```bash
npm test
```

## Stack

- **Backend**: Node.js, Express, [better-sqlite3](https://github.com/WiseLibs/better-sqlite3), multer
- **Frontend**: vanilla HTML/CSS/JS, [Chart.js](https://www.chartjs.org/)
