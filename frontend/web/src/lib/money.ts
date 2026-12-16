const formatter = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export const formatMoney = (paise: number) => formatter.format(paise / 100);