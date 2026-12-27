# Rethinking Prosperity

Income per person grew in 126 of 141 countries. In 79 of them, more people now feel worry, sadness or anger. This site shows what changed, country by country.

[Open the website](https://rethinking-prosperity.vercel.app)

![One arrow for each country, from its first years to its last](docs/preview.png)

## Pages

- **Story**: the findings, in five charts.
- **Charts**: 18 charts on money, daily life, feelings and society. Mark any country on them.
- **Countries**: 32 measures for 217 countries, from 1990 to 2024.
- **Compare**: any two measures, year by year.

## Run locally

```sh
npm ci
npm run dev
```

Open the address Vite prints. Run `npm run build` for a production build.

## Data

The files in `public/data` come from [the analysis](https://github.com/HaseebUllahButt/Rethinking-Prosperity). To write them again, run this in that project:

```sh
python pipeline/website.py ../Rethinking-Prosperity-Site/public/data
```

## Authors

Haseeb Ullah Butt, Huda Noor Ahmad, Jameel Anwar and Muhammad Ahmad.
