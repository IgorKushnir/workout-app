export function Header({ title, back = '#/' }: { title: string; back?: string }) {
  return (
    <header className="header">
      <a className="button" href={back}>
        ‹ Back
      </a>
      <h1>{title}</h1>
    </header>
  );
}
