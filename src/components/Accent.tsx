/** Sets the last `last` words of a (translated) heading in the italic serif accent. */
export function Accent({ text, last = 1 }: { text: string; last?: number }) {
  const words = text.split(" ");
  const head = words.slice(0, -last).join(" ");
  const tail = words.slice(-last).join("\u00a0");
  return <>{head}{head && " "}<span className="accent-serif">{tail}</span></>;
}
