/**
 * Keep the euro sign at the same contrast as the surrounding digits.
 * Pass a string from lib/domain/money (formatEUR, formatEURWhole…).
 */
export function Money({ value }: { value: string }) {
  const at = value.indexOf("€");
  if (at === -1) return value;
  return (
    <>
      {value.slice(0, at)}
      <span className="currency">€</span>
      {value.slice(at + 1)}
    </>
  );
}
