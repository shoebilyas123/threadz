import { cn } from '../../lib/cn';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip';

/**
 * Tilted warning-yellow "Beta" strip with an explanatory tooltip.
 * @param className - extra classes merged onto the strip
 */
export function BetaRibbon({ className }: { className?: string }) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            className={cn(
              'bg-warning text-warning-foreground rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase select-none',
              className,
            )}
          >
            Beta
          </span>
        </TooltipTrigger>
        <TooltipContent>Beta: features may change</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
