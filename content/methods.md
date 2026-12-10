title: Data and methods
dek: We collected and compared the prices of 418 individual items across 22 grocery stores representing four major chains in Boston this fall.
---

## Collecting prices

Prices were collected in-person or online when stores guaranteed online prices matched in-store. They were largely collected during the week of Nov. 6-13. Spot checks on occasional items were performed throughout the rest of November and early December. 

## Selecting stores

Stores were selected based on proximity to public transit stations.

## Choosing items

Our 19-item basket is based on the recommendations of the USDA Thrifty Food Plan for a family of two. It does not take into account dietary restrictions or allergies.

## Comparing prices across stores

Of course, stores don't sell items in exactly the same quantities, making it difficult to compare apples to apples (if you'll allow the pun). So in order to standardize quantities to match those suggested by the USDA, each price was adjusted by a "b" variable of 0.60. So the adjusted price is calculated as:

Adjusted price = recorded price x (target size/recorded size)^b

This is to ensure that bulk pricing based on package size is accounted for and based on a method from [Hossain and Bauner](https://ageconsearch.umn.edu/record/335447?v=pdf). 

A more straightforward method of comparing prices is to reduce the price of an item to its smallest unit and multiply to get the desired quantity. However, this loses the nuance of how packaging sizes change prices and can penalize those on strict budgets. There was not a meaningful difference between the results of these methods. Whole Foods Back Bay is the most expensive store under both, and the cheapest is a Stop & Shop under both: Roslindale with our method and Dorchester with the simpler one, 4 cents apart. 

## Limitations

We only surveyed a select group of Boston's grocery stores to account for time and resource constraints.

## AI disclosure

Claude was used to help clean the data, make the "Boston Aisle Gauntlet" game, and build this site. All reporting and data collection is original work by the group members.


## The data

Each store's total for the 19-item basket is below, cheapest to priciest. Every price we collected, with our notes and corrections, is in the full dataset.

{{download file="data/Grocery_Data_Cleaned_4.xlsx" label="Download the full dataset (Excel workbook)"}}

{{table source="stores"}}
