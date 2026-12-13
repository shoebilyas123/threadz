import { components } from '@/globals';

interface OpenSourcePointsProps {
  points: { title: string; body: string }[];
}

/**
 * Lays out the open-source selling points as a row of cards.
 * @param props The title and body of each point.
 * @returns The card grid.
 */
export function OpenSourcePoints({ points }: OpenSourcePointsProps) {
  return (
    <ul className="grid gap-4 sm:grid-cols-3">
      {points.map((point) => (
        <li key={point.title}>
          <components.Card className="h-full">
            <components.CardHeader>
              <components.CardTitle>{point.title}</components.CardTitle>
              <components.CardDescription>{point.body}</components.CardDescription>
            </components.CardHeader>
          </components.Card>
        </li>
      ))}
    </ul>
  );
}
