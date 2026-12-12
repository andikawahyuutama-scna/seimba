import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import '../../css/dashboard.css';
import '../../css/profile.css';
import {
    getInitials,
    reminderItems,
    type PreferenceFormValues,
    type ProfileFormValues,
    type ProfilePageProps,
    type ReminderKey,
    type ReminderPreferences,
} from '@/components/profile/profile-constants';
import ProfileDetailsForm from '@/components/profile/profile-details-form';
import ProfileEditDialog from '@/components/profile/profile-edit-dialog';
import ProfilePreferencesCard from '@/components/profile/profile-preferences-card';
import ProfileRemindersCard from '@/components/profile/profile-reminders-card';
import ProfileSuccessDialog from '@/components/profile/profile-success-dialog';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';
import ProfileSummaryCard from '@/components/profile/profile-summary-card';
import { useAppearance } from '@/hooks/use-appearance';
import type { Appearance } from '@/hooks/use-appearance';

function toPreferenceValues(
    preferences: ProfilePageProps['preferences'],
): PreferenceFormValues {
    return {
        theme: preferences.theme,
        timezone: preferences.timezone,
        notifications: preferences.notifications,
        reminder_enabled: preferences.reminder_enabled,
        daily_goal_minutes: preferences.daily_goal_minutes,
        preferred_work_duration: preferences.preferred_work_duration,
        preferred_break_duration: preferences.preferred_break_duration,
        daily_screen_time_limit_minutes:
            preferences.daily_screen_time_limit_minutes,
        daily_check_in_time: preferences.daily_check_in_time,
    };
}

function toReminderPreferences(
    categories: Record<string, boolean>,
): ReminderPreferences {
    const state = {} as ReminderPreferences;

    for (const item of reminderItems) {
        state[item.key] = categories[item.preferenceKey] ?? true;
    }

    return state;
}

export default function Profile() {
    const page = usePage();
    const props = page.props as unknown as ProfilePageProps;
    const { updateAppearance } = useAppearance();

    const defaultName = props.account.name;
    const defaultEmail = props.account.email;

    const [assistantOpen, setAssistantOpen] = useState(false);
    const [profile, setProfile] = useState<ProfileFormValues>({
        name: defaultName,
        focus: 'Menjaga energi kerja tetap stabil',
        goal: 'Ingin agar pola hidup sehat',
        reminderTime: props.preferences.daily_check_in_time,
        hobby: 'Badminton',
        age: '18',
        height: '170',
        weight: '58',
        email: defaultEmail,
    });
    const [preferences, setPreferences] = useState<PreferenceFormValues>(
        toPreferenceValues(props.preferences),
    );
    const [reminders, setReminders] = useState<ReminderPreferences>(
        toReminderPreferences(props.preferences.reminder_categories),
    );
    const [editOpen, setEditOpen] = useState(false);
    const [successType, setSuccessType] = useState<
        'profile' | 'reminders' | null
    >(null);
    const [photoUrl, setPhotoUrl] = useState('');
    const [savingPreferences, setSavingPreferences] = useState(false);
    const [savingReminders, setSavingReminders] = useState(false);

    const errors = (page.props.errors ?? {}) as Record<string, string>;

    useEffect(() => {
        setPreferences(toPreferenceValues(props.preferences));
        setReminders(
            toReminderPreferences(props.preferences.reminder_categories),
        );
    }, [props.preferences]);

    const initials = getInitials(profile.name || defaultName);

    const updateProfileField = (
        field: keyof ProfileFormValues,
        value: string,
    ) => {
        setProfile((current) => ({ ...current, [field]: value }));
    };

    const updatePreferenceField = (
        field: keyof PreferenceFormValues,
        value: string | number | boolean,
    ) => {
        setPreferences((current) => ({ ...current, [field]: value }));
    };

    const handleToggleReminder = (key: ReminderKey, checked: boolean) => {
        setReminders((current) => ({ ...current, [key]: checked }));
    };

    const saveProfile = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSuccessType('profile');
    };

    const handlePhotoChange = (_file: File | null, url: string) => {
        setPhotoUrl(url);
    };

    const handleSaveAccount = (newEmail: string) => {
        if (newEmail) {
            updateProfileField('email', newEmail);
        }
        setSuccessType('profile');
    };

    const savePreferences = () => {
        if (savingPreferences) {
            return;
        }

        router.patch('/preferences', preferences, {
            preserveScroll: true,
            onStart: () => setSavingPreferences(true),
            onSuccess: () => {
                updateAppearance(preferences.theme as Appearance);
            },
            onFinish: () => setSavingPreferences(false),
        });
    };

    const saveReminders = () => {
        if (savingReminders) {
            return;
        }

        const reminderCategories: Record<string, boolean> = {};

        for (const item of reminderItems) {
            reminderCategories[item.preferenceKey] = reminders[item.key];
        }

        router.patch(
            '/preferences',
            { reminder_categories: reminderCategories },
            {
                preserveScroll: true,
                onStart: () => setSavingReminders(true),
                onSuccess: () => setSuccessType('reminders'),
                onFinish: () => setSavingReminders(false),
            },
        );
    };

    return (
        <>
            <Head title="Profil Saya" />
            <div className="seimba-dashboard profile-page">
                <SeimbaSidebar
                    activePage="profile"
                    onOpenAssistant={() => setAssistantOpen(true)}
                />

                <main className="seimba-dashboard__main">
                    <header className="seimba-dashboard__header profile-page__header">
                        <div>
                            <span>AKUN & PREFERENSI</span>
                            <h1>Profil Saya</h1>
                        </div>
                        <div className="seimba-dashboard__header-actions profile-page__header-actions">
                            <Link
                                className="profile-page__back"
                                href="/dashboard"
                            >
                                <ArrowLeft aria-hidden="true" />
                                Kembali ke Dashboard
                            </Link>
                            <SeimbaNotificationMenu />
                            <SeimbaAccountMenu />
                        </div>
                    </header>

                    <div className="profile-page__content">
                        <ProfileSummaryCard
                            name={profile.name}
                            email={profile.email}
                            initials={initials}
                            photoUrl={photoUrl}
                            onOpenEdit={() => setEditOpen(true)}
                        />

                        <div className="profile-page__grid">
                            <ProfileDetailsForm
                                profile={profile}
                                onChangeField={updateProfileField}
                                onSubmit={saveProfile}
                            />

                            <ProfileRemindersCard
                                reminders={reminders}
                                onToggleReminder={handleToggleReminder}
                                onApply={saveReminders}
                                disabled={savingReminders}
                                error={errors['reminder_categories'] ?? null}
                            />

                            <ProfilePreferencesCard
                                values={preferences}
                                themeOptions={props.options.themes}
                                timezoneOptions={props.options.timezones}
                                errors={errors}
                                processing={savingPreferences}
                                onChange={updatePreferenceField}
                                onSubmit={savePreferences}
                            />
                        </div>

                        <p className="profile-page__demo-note">
                            Preferensi aplikasi dan pengingat tersimpan ke
                            akunmu. Isian profil lainnya masih bersifat lokal di
                            halaman ini.
                        </p>
                    </div>
                </main>
            </div>

            <SeimbaAiAssistant
                open={assistantOpen}
                onOpenChange={setAssistantOpen}
                showLauncher={false}
            />

            <ProfileEditDialog
                open={editOpen}
                currentEmail={profile.email}
                initials={initials}
                photoUrl={photoUrl}
                onOpenChange={setEditOpen}
                onPhotoChange={handlePhotoChange}
                onSaveAccount={handleSaveAccount}
            />

            <ProfileSuccessDialog
                successType={successType}
                profileName={profile.name}
                reminders={reminders}
                onClose={() => setSuccessType(null)}
            />
        </>
    );
}
