# expense-explorer

![expense explorer](./expense-explorer.png)

Created to better make sense of my spending.
It reads in a CSV from iExpense (mobile app), and feeds in all expenses into elasticsearch. Elastic queries are used along with some backend logic to make more actionable data, this is then rendered in a react SPA, having been served via graphQL.

Stack:
- React TS / redux
- Node TS / graphQL API / elasticsearch
- docker / docker-compose

## setup

### pre-run setup

0. [clone repo & cd in]
1. Make a copy of the environmental variables required by running `cp .env.sample .env` and then fill them all in.

### run

1. run `./sai.sh` - builds + starts the containers, imports your data (below) and opens the app
2. browse to
  - `http://localhost:3400` for the client
  - `http://localhost:3300/graphql` to explore the API
  - `http://localhost:1359` for dejavu (enter `http://localhost:9201` for host, and `expense-explorer-index` for index.)

## data import

- update the env var `DROPBOX_DIR` to contain your own export folder
	- import script reads all CSVs in that folder (one per year, e.g. `ix_2026.csv`, re-exports overwrite)
- run `docker-compose run --rm server yarn run import` to read in expenses
	- or just `bash ./sai.sh` to start the containers *and* run the importer

## todo

- split up schema file

bigger features (maybe later):
- filterable table of expenses
- tests..
- make an integration to my photo library, letting me see pictures from the day of an expense
- chart: "adjusted budget" line (the per-period allowance needed to come in on target)
- projection + budget forecast for a custom date range that contains today (custom ranges never project at the moment)

## usecases

- see a month by month summary of expenses
- for a single expense, see all instances of it
- summary and calendar view
- see a yearly view
- option to omit certain items from a report (like bhutan trip)

## gql

```
{
  summary(date:1566017598, scope: "month") {
    expenses {
      date,
      vendor
    }
  }
}
```