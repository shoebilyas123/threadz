import { CreditCard, Cpu, LogOut, Settings } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useSession } from '../../hooks/use-session';
import { useSignOut } from '../../hooks/use-sign-out';
import { Avatar, AvatarFallback, AvatarImage } from '../molecules/avatar';
import { Button } from '../molecules/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../molecules/dropdown-menu';

export function UserMenu() {
  const { user } = useSession();
  const signOut = useSignOut();
  const navigate = useNavigate();

  if (!user) return null;

  const label = user.name ?? user.email;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="h-10 w-full justify-start gap-2 px-2"
          aria-label="Account"
        >
          <Avatar className="size-7">
            {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt="" /> : null}
            <AvatarFallback className="text-xs">{label.slice(0, 1).toUpperCase()}</AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1 truncate text-left text-sm">{label}</span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" side="top" className="w-56">
        <DropdownMenuLabel className="space-y-0.5">
          <p className="truncate text-sm font-medium">{label}</p>
          <p className="text-muted-foreground truncate text-xs font-normal">{user.email}</p>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuItem onSelect={() => void navigate('/settings/profile')}>
          <Settings />
          Settings
        </DropdownMenuItem>

        <DropdownMenuItem onSelect={() => void navigate('/settings/llm')}>
          <Cpu />
          LLM
        </DropdownMenuItem>

        <DropdownMenuItem onSelect={() => void navigate('/settings/billing')}>
          <CreditCard />
          Billing
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          onSelect={() => signOut.mutate(undefined, { onSuccess: () => void navigate('/login') })}
        >
          <LogOut />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
