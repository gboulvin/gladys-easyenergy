# easyEnergy

Dynamic electricity and gas prices in the Netherlands (easyEnergy): hourly rates.

The integration reads the public easyEnergy tariffs (cloud, no account, no API key). It is meant for Dutch dynamic contracts.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **easyEnergy** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab:

- **Prices**: with or without the 21 % Dutch VAT (with by default).
- **Refresh interval**: how often easyEnergy is queried (15 minutes by default, 5 minutes minimum).
- **Test the connection**: queries easyEnergy and shows the current price.

## Usage

In the Discovery tab, add the two devices:

- **easyEnergy electricity**: current, next hour, average, lowest and highest price of the day, and the feed-in (return) price, in EUR/kWh.
- **easyEnergy gas**: current, next hour and average price of the day, in EUR/m³.

Values are updated every minute from the tariffs fetched at your refresh interval, and kept in history so you can draw charts. Tomorrow's electricity prices are usually published in the middle of the afternoon.

## Scenes and dashboards

**Scene triggers**

- _Electricity price level changed_: the current hour is cheap, normal or expensive compared to today's average (±10 %). Filter on the level; variables: `level`, `price`, `average_price`.
- _Tomorrow's prices published_: variables `date`, `min_price`, `max_price`, `average_price`.

**Scene actions**

- _Refresh the prices_: queries easyEnergy now (electricity or gas); outputs `price`, `average_price`, `level`.
- _Find the cheapest electricity hour_: today or tomorrow; outputs `hour` (HH:MM, Amsterdam time), `price`, `average_price`.

**Widget**: _Energy prices_ shows the hourly curve of today and tomorrow, the current electricity and gas prices, the price level, the cheapest hour and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-easyenergy/issues).
