// Each calculator is one spec. The engine in app.mjs knows nothing about any of them.
//
// run(input, a, b) gets the amount and two country rows, and returns
//   value, unit   the headline figure
//   say           one sentence that answers the question
//   steps         the arithmetic, so a reader can check it
// `check` is a worked example computed by hand from the inputs shown in it.

const money = (x, cur) => `${cur} ${round(x)}`;
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const short = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 3 });
export const round = x => (x >= 100 ? whole : short).format(x);

/** Country name as it reads inside a sentence. */
export function the(c) {
  if (c.name === "Congo, Dem. Rep.") return "the Democratic Republic of the Congo";
  if (c.name === "Congo, Rep.") return "the Republic of the Congo";
  const name = c.name.replace(/, .*$/, "");
  return /^(United|Netherlands|Philippines|Bahamas|Gambia|Maldives|Comoros|Seychelles|Isle)|Republic$|Islands$/.test(name) ? `the ${name}` : name;
}

export const tools = [
  {
    id: "paid-from-abroad",
    name: "Paid from abroad",
    question: "I am paid in one country's money and live in another. What is that pay worth where I live?",
    amount: { label: "Pay", start: 1300 }, a: { label: "Paid in the money of", start: "USA" }, b: { label: "Living in", start: "COL" },
    run(amount, a, b) {
      const local = (amount / a.fx) * b.fx, feels = (local / b.ppp) * a.ppp;
      return {
        value: feels, unit: a.cur,
        say: `In ${the(b)}, ${money(amount, a.cur)} buys about what ${money(feels, a.cur)} buys in ${the(a)}.`,
        steps: [
          `${money(amount, a.cur)} at ${round(b.fx / a.fx)} ${b.cur} per ${a.cur} is ${money(local, b.cur)}`,
          `Prices: what costs ${round(a.ppp)} ${a.cur} in ${the(a)} costs ${round(b.ppp)} ${b.cur} in ${the(b)}`,
        ],
        leavesOut: "taxes, rent in your city, and imported goods, which cost much the same everywhere.",
      };
    },
    check: { amount: 1000, a: { fx: 1, ppp: 1 }, b: { fx: 4000, ppp: 1600 }, value: 2500 },
  },
  {
    id: "same-life",
    name: "Same life elsewhere",
    question: "If I move, what pay would let me buy the same things?",
    amount: { label: "Pay now", start: 3000 }, a: { label: "Living in", start: "USA" }, b: { label: "Moving to", start: "ESP" },
    run(amount, a, b) {
      const need = (amount / a.ppp) * b.ppp, exchanged = (amount / a.fx) * b.fx;
      return {
        value: need, unit: b.cur,
        say: `${money(need, b.cur)} in ${the(b)} buys about what ${money(amount, a.cur)} buys in ${the(a)}.`,
        steps: [
          `Prices: what costs ${round(a.ppp)} ${a.cur} in ${the(a)} costs ${round(b.ppp)} ${b.cur} in ${the(b)}`,
          `Exchanging the money instead would give ${money(exchanged, b.cur)}`,
        ],
        leavesOut: "taxes, health care you would pay for yourself, and price gaps between cities.",
      };
    },
    check: { amount: 1600, a: { fx: 4000, ppp: 1600 }, b: { fx: 0.9, ppp: 0.6 }, value: 0.6 },
  },
  {
    id: "currency",
    name: "Average exchange rate",
    question: "What was this money worth in another currency, on average over the year?",
    amount: { label: "Amount", start: 100 }, a: { label: "From", start: "USA" }, b: { label: "To", start: "MEX" },
    run(amount, a, b) {
      const value = (amount / a.fx) * b.fx;
      return {
        value, unit: b.cur,
        say: `${money(amount, a.cur)} was worth ${money(value, b.cur)} at the average rate for the year.`,
        steps: [`1 ${a.cur} was ${round(b.fx / a.fx)} ${b.cur}`],
        leavesOut: "today's rate and bank fees. Use it for yearly reports, not for sending money.",
      };
    },
    check: { amount: 10, a: { fx: 2, ppp: 1 }, b: { fx: 20, ppp: 1 }, value: 100 },
  },
  {
    id: "economies",
    name: "Size of an economy",
    question: "How many of one economy fit inside another?",
    a: { label: "Economy of", start: "USA" }, b: { label: "Measured in economies of", start: "COL" },
    run(_, a, b) {
      const value = a.gdp / b.gdp, people = a.perHead / b.perHead;
      return {
        value, unit: "times",
        say: `The economy of ${the(a)} is ${round(value)} times the size of the economy of ${the(b)}.`,
        steps: [
          `GDP: ${round(a.gdp / 1e9)} billion US dollars against ${round(b.gdp / 1e9)} billion`,
          `Per person the ratio is ${round(people)}`,
        ],
        leavesOut: "price differences and unpaid or unrecorded work.",
      };
    },
    check: { a: { gdp: 300, perHead: 1 }, b: { gdp: 60, perHead: 1 }, value: 5 },
  },
  {
    id: "share-per-person",
    name: "Pay against output",
    question: "How does my monthly pay compare with what the economy makes per person?",
    amount: { label: "Pay each month", start: 1300 }, a: { label: "Paid in the money of", start: "USA" }, b: { label: "Compared with", start: "COL" },
    run(amount, a, b) {
      const year = (amount * 12) / a.fx, each = b.perHead, value = year / each;
      return {
        value, unit: "times",
        say: `That pay is ${round(value)} times the yearly output per person of ${the(b)}.`,
        steps: [`${money(amount, a.cur)} a month is US$ ${round(year)} a year`, `GDP per person is US$ ${round(each)}`],
        leavesOut: "the fact that GDP per person counts children and retired people, so it is not an average wage.",
      };
    },
    check: { amount: 100, a: { fx: 1 }, b: { perHead: 600 }, value: 2 },
  },
];
