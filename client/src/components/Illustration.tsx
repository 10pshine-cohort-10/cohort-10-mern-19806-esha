interface IllustrationProps {
  svg: string;
  className?: string;
}

/**
 * Shows one of our own SVG illustrations inline, so the page fonts and CSS animations apply.
 * Only ever pass files from src/assets/illustrations (never user content).
 */
export function Illustration({ svg, className }: Readonly<IllustrationProps>) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: svg }} />;
}
