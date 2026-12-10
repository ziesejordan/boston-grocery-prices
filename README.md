# Boston grocery prices

A data journalism project by Lily Blair, Kirsten Burek, Kay Gonzales and Jordan Ziese.

## How to edit

To edit on GitHub, open a file, click the pencil icon, make your change, then click **Commit changes**. The live site updates within a few minutes.

- **Story:** `content/story.md`. Other pages: `content/snap.md` (SNAP benefits), `content/pricing.md` (Price discrimination), `content/methods.md` (How we did this).
- **Headline and dek:** the `title:` and `dek:` lines above the `---` line at the top of each page file.
- **Store totals:** `data/stores.csv`. All prices: `data/prices.csv`. Full workbook: `data/Grocery_Data_Cleaned_4.xlsx`.

## Blocks you can type in a page

- Link: `[words to link](https://full-address)`. To another page on the site: `[see our methods](#methods)`
- Bold: `**words**`
- Flourish chart: `{{flourish id="12345678"}}` (the number from the chart's Flourish link). Side by side: `{{flourish ids="111, 222, 333"}}`
- Datawrapper chart: `{{datawrapper id="oQCTH"}}` (the code from the chart's link)
- The price game: `{{game}}`. The income map: `{{embed file="map.html"}}`
- Store totals table: `{{table source="stores"}}`. Download button: `{{download file="data/Grocery_Data_Cleaned_4.xlsx" label="Download the full dataset (Excel workbook)"}}`
