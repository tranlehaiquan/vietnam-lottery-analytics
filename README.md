# Vietnam Lottery Analytics Tool

A Vietnamese lottery data crawler and analysis tool. It retrieves traditional lottery data, implements various analytical patterns (frequency analysis, đầu/đuôi head/tail analysis, lô gan detection, and digit sums), and visualizes the results on a modern dark-themed web dashboard.

---

## Workspace Structure

The project is structured as a pnpm monorepo:

```
vietnam-lottery-analytics/
├── apps/
│   ├── backend/     # Express API server (SQLite database connection)
│   └── frontend/    # Vite React application styled with Tailwind CSS v4
├── packages/
│   └── crawler/     # Shared, database-independent HTML scraper package
├── package.json     # Workspace commands and scripts
└── README.md        # Documentation and database schema
```

---

## Getting Started

### Prerequisites
- Node.js (v18+)
- pnpm (v8+)

### Installation
Run the following command in the root folder to install all workspace dependencies:
```bash
pnpm install
```

### Running the Development Environment
To spin up both the **backend Express API server** (on port `5001`) and the **frontend Vite Dev server** (on port `5173`) concurrently, run:
```bash
pnpm dev
```

### Seeding / Crawling Data via CLI
You can manually run a script command to trigger historical data crawling and database synchronization:
```bash
pnpm crawl [region-key] [days-count]
```

- **`region-key`**: `mien-bac` (XSMB), `mien-nam` (XSMN), or `mien-trung` (XSMT). (Default is `mien-bac`)
- **`days-count`**: Number of days of history to sync. (Default is `100`)

Example to sync the past 30 days of Southern (XSMN) drawings:
```bash
pnpm crawl mien-nam 30
```

---

## Database Schema (ER Diagram)

The tool utilizes a local SQLite database (`lottery.db`) stored under `apps/backend/lottery.db` to save drawings and scraped results.

The relational diagram representing the database structure is called an **Entity-Relationship Diagram (ER Diagram)**.

```mermaid
erDiagram
    drawings ||--o{ prize_results : "has many"
    
    drawings {
        integer id PK "AUTOINCREMENT"
        text region "e.g. MB, MN, MT"
        text province "e.g. Bạc Liêu"
        text date "YYYY-MM-DD"
    }
    
    prize_results {
        integer id PK "AUTOINCREMENT"
        integer drawing_id FK "REFERENCES drawings(id)"
        text prize_name "e.g. DB, 1, 2, 3"
        text value "Space-separated numbers"
    }
```

### Table Definitions

#### 1. `drawings` Table
Stores metadata for each individual lottery drawing instance.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Unique identifier for the drawing. |
| `region` | `TEXT` | `NOT NULL` | The region of the drawing: `MB` (Mền Bắc), `MN` (Miền Nam), or `MT` (Miền Trung). |
| `province` | `TEXT` | `NOT NULL` | The province of the drawing. |
| `date` | `TEXT` | `NOT NULL` | The drawing date represented in `YYYY-MM-DD` format. |

> **Unique constraint:** There is a unique index across `(region, province, date)` to prevent duplicate entries for the same drawing.

#### 2. `prize_results` Table
Stores the actual winning numbers matching a specific drawing.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Unique identifier for the prize line. |
| `drawing_id` | `INTEGER` | `NOT NULL`, `FOREIGN KEY` | References `drawings.id` with `ON DELETE CASCADE`. |
| `prize_name` | `TEXT` | `NOT NULL` | The name of the prize tier (e.g., `DB` for Đặc Biệt, `1` for Giải Nhất, etc.). |
| `value` | `TEXT` | `NOT NULL` | Space-separated winning numbers (e.g., `"83703 71807"` for multiple winning numbers in a tier). |

### Indices
To optimize query performance for analytical calculations, the following indices are maintained:
- `idx_drawings_date` on `drawings(date)`
- `idx_drawings_region` on `drawings(region)`
- `idx_prize_results_drawing` on `prize_results(drawing_id)`
