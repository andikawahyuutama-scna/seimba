import { Search, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';

export type SearchableDashboardItem = {
    label: string;
    section: string;
    keywords: string;
};

type Props = {
    userName: string;
    searchableItems: SearchableDashboardItem[];
};

function getGreeting(hour: number): string {
    if (hour >= 4 && hour < 11) {
        return 'Selamat pagi,';
    }

    if (hour >= 11 && hour < 15) {
        return 'Selamat siang,';
    }

    if (hour >= 15 && hour < 18) {
        return 'Selamat sore,';
    }

    return 'Selamat malam,';
}

export default function DashboardHeader({ userName, searchableItems }: Props) {
    const [search, setSearch] = useState('');
    const [searchStatus, setSearchStatus] = useState('');
    const [greeting, setGreeting] = useState<string | null>(null);

    useEffect(() => {
        const updateGreeting = () => {
            setGreeting(getGreeting(new Date().getHours()));
        };

        updateGreeting();
        const interval = window.setInterval(updateGreeting, 60_000);

        return () => window.clearInterval(interval);
    }, []);

    const searchQuery = search.trim().toLocaleLowerCase('id-ID');
    const searchResults = searchQuery
        ? searchableItems
              .filter((item) =>
                  `${item.label} ${item.keywords}`
                      .toLocaleLowerCase('id-ID')
                      .includes(searchQuery),
              )
              .slice(0, 6)
        : [];

    const selectSearchResult = (item: SearchableDashboardItem) => {
        document.getElementById(item.section)?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
        });
        setSearchStatus(`Menampilkan ${item.label}.`);
    };

    const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const result = searchResults[0];

        if (!searchQuery) {
            setSearchStatus('');
        } else if (result) {
            selectSearchResult(result);
        } else {
            setSearchStatus(
                `Tidak ada hasil untuk “${search.trim()}”. Coba kata kunci lain.`,
            );
        }
    };

    return (
        <header className="seimba-dashboard__header" id="dashboard">
            <div>
                <span>{greeting ?? 'Selamat pagi,'}</span>
                <h1>{userName}</h1>
                <p>
                    Langkahmu hari ini sudah sangat baik. Teruskan ritme
                    sehatmu.
                </p>
            </div>
            <div className="seimba-dashboard__header-actions">
                <form
                    className="seimba-dashboard__search"
                    role="search"
                    onSubmit={handleSearchSubmit}
                >
                    <Search aria-hidden="true" />
                    <input
                        aria-label="Cari kegiatan atau bagian"
                        placeholder="Cari tugas, fitur, atau kebiasaan..."
                        value={search}
                        aria-expanded={searchResults.length > 0}
                        aria-controls="dashboard-search-results"
                        aria-autocomplete="list"
                        onChange={(event) => {
                            setSearch(event.target.value);
                            setSearchStatus('');
                        }}
                    />
                    {search && (
                        <button
                            className="seimba-dashboard__search-clear"
                            type="button"
                            aria-label="Hapus pencarian"
                            onClick={() => {
                                setSearch('');
                                setSearchStatus('');
                            }}
                        >
                            <X aria-hidden="true" />
                        </button>
                    )}
                    {searchQuery && (
                        <div
                            className="seimba-dashboard__search-results"
                            id="dashboard-search-results"
                            role="listbox"
                            aria-label="Hasil pencarian dashboard"
                        >
                            {searchResults.length > 0 ? (
                                searchResults.map((item) => (
                                    <button
                                        type="button"
                                        role="option"
                                        aria-selected="false"
                                        key={`${item.section}-${item.label}`}
                                        onClick={() => selectSearchResult(item)}
                                    >
                                        <Search aria-hidden="true" />
                                        <span>{item.label}</span>
                                        <small>
                                            {item.section === 'task-planner'
                                                ? 'Tugas'
                                                : 'Dashboard'}
                                        </small>
                                    </button>
                                ))
                            ) : (
                                <p>
                                    Tidak ada hasil. Coba “tugas”, “mood”, atau
                                    “screen time”.
                                </p>
                            )}
                        </div>
                    )}
                </form>
                <SeimbaNotificationMenu />
                <SeimbaAccountMenu />
            </div>
            {searchStatus && (
                <span className="seimba-dashboard__search-status" role="status">
                    {searchStatus}
                </span>
            )}
        </header>
    );
}
