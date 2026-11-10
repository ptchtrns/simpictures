// Flag emoji of an ISO 3166-1 alpha-2 code, built from regional indicators.
const countryFlag = (code: string) =>
  /^[A-Z]{2}$/i.test(code)
    ? String.fromCodePoint(
        ...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65),
      )
    : '';

export default countryFlag;
