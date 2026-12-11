import { Link, usePage } from '@inertiajs/react';
import { LogOut, UserRound } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { logout } from '@/routes';
import '../../css/seimba-account-menu.css';

export default function SeimbaAccountMenu() {
    const { auth } = usePage().props;
    const name = auth.user?.name || 'Nadia Kusuma';
    const email = auth.user?.email || 'nadia.kusuma@seimba.id';
    const initials = name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    className="seimba-dashboard__avatar seimba-account-menu__trigger"
                    type="button"
                    aria-label={`Buka menu akun ${name}`}
                    title={name}
                >
                    {initials}
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                className="seimba-account-menu"
                align="end"
                sideOffset={8}
            >
                <div className="seimba-account-menu__identity">
                    <span className="seimba-account-menu__initials">
                        {initials}
                    </span>
                    <span className="seimba-account-menu__user">
                        <strong>{name}</strong>
                        <small>{email}</small>
                    </span>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link
                        href="/profile"
                        className="seimba-account-menu__profile-link"
                    >
                        <UserRound aria-hidden="true" />
                        Profil Saya
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="mt-2">
                    <Link
                        href={logout()}
                        as="button"
                        className="seimba-account-menu__logout"
                    >
                        <LogOut aria-hidden="true" />
                        Log Out
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
