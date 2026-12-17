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
import ProfilePushCard from '@/components/profile/profile-push-card';
import ProfileRemindersCard from '@/components/profile/profile-reminders-card';
import ProfileSuccessDialog from '@/components/profile/profile-success-dialog';
import ProfileSummaryCard from '@/components/profile/profile-summary-card';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import '../../css/dashboard.css';
import '../../css/profile.css';
import '../../css/push.css';

type ExtendedProfileFormValues = ProfileFormValues & {
    phone?: string;
};

function toPreferenceValues(
    preferences: ProfilePageProps['preferences'],
): PreferenceFormValues {
    return {
        timezone: preferences.timezone,
        notifications: preferences.notifications,
        reminder_enabled: preferences.reminder_enabled,
        daily_goal_minutes: preferences.daily_goal_minutes,
        preferred_work_duration: preferences.preferred_work_duration,
        preferred_break_duration: preferences.preferred_break_duration,
        daily_screen_time_limit_minutes:
            preferences.daily_screen_time_limit_minutes,
        daily_check_in_time: preferences.daily_check_in_time,
        quiet_hours_enabled: preferences.quiet_hours_enabled,
        quiet_hours_start: preferences.quiet_hours_start,
        quiet_hours_end: preferences.quiet_hours_end,
        daily_reminder_limit: preferences.daily_reminder_limit,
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

function toProfileValues(
    props: ProfilePageProps & {
        account: ProfilePageProps['account'] & {
            phone?: string | null;
        };
    },
): ExtendedProfileFormValues {
    const details = props.profileDetails;

    return {
        name: props.account.name,
        focus: details?.focus ?? '',
        goal: details?.goal ?? '',
        reminderTime: details?.reminder_time ?? '',
        hobby: details?.hobby ?? '',
        age: details?.age != null ? String(details.age) : '',
        height: details?.height != null ? String(details.height) : '',
        weight: details?.weight != null ? String(details.weight) : '',
        email: props.account.email,
        phone: details?.phone ?? props.account.phone ?? '',
    };
}

export default function Profile() {
    const page = usePage();
    const props = page.props as unknown as ProfilePageProps & {
        account: ProfilePageProps['account'] & {
            phone?: string | null;
        };
    };

    const defaultName = props.account.name;

    const [assistantOpen, setAssistantOpen] = useState(false);
    const [profile, setProfile] = useState<ExtendedProfileFormValues>(() =>
        toProfileValues(props),
    );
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
    const [photoPreview, setPhotoPreview] = useState('');
    const [pendingPhoto, setPendingPhoto] = useState<File | null>(null);
    const [removePhoto, setRemovePhoto] = useState(false);
    const [savingProfile, setSavingProfile] = useState(false);
    const [savingPreferences, setSavingPreferences] = useState(false);
    const [savingReminders, setSavingReminders] = useState(false);

    const errors = (page.props.errors ?? {}) as Record<string, string>;

    useEffect(() => {
        setPreferences(toPreferenceValues(props.preferences));
        setReminders(
            toReminderPreferences(props.preferences.reminder_categories),
        );
    }, [props.preferences]);

    useEffect(() => {
        setProfile(toProfileValues(props));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.account, props.profileDetails]);

    useEffect(() => {
        setPhotoPreview('');
        setPendingPhoto(null);
        setRemovePhoto(false);
    }, [props.account.avatarUrl]);

    const initials = getInitials(profile.name || defaultName);
    const photoUrl = removePhoto
        ? ''
        : photoPreview || props.account.avatarUrl || '';

    const updateProfileField = (
        field: keyof ExtendedProfileFormValues,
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

        if (savingProfile) {
            return;
        }

        router.patch(
            '/profile',
            {
                name: profile.name.trim(),
                focus: profile.focus.trim() || null,
                goal: profile.goal.trim() || null,
                reminder_time: profile.reminderTime.trim() || null,
                hobby: profile.hobby.trim() || null,
                age: profile.age.trim() === '' ? null : Number(profile.age),
                height:
                    profile.height.trim() === ''
                        ? null
                        : Number(profile.height),
                weight:
                    profile.weight.trim() === ''
                        ? null
                        : Number(profile.weight),
            },
            {
                preserveScroll: true,
                onStart: () => setSavingProfile(true),
                onSuccess: () => setSuccessType('profile'),
                onFinish: () => setSavingProfile(false),
            },
        );
    };

    const handlePhotoChange = (
        file: File | null,
        url: string,
        remove = false,
    ) => {
        setPendingPhoto(file);
        setPhotoPreview(url);
        setRemovePhoto(remove);
    };

    const handleSaveAccount = (newEmail?: string, newPhone?: string) => {
        const payload: Record<string, string> = {};

        if (newEmail) {
            payload.email = newEmail;
        }

        if (newPhone) {
            payload.phone = newPhone;
        }

        const finish = () => {
            if (Object.keys(payload).length === 0) {
                setEditOpen(false);
                setSuccessType('profile');
                return;
            }

            router.patch('/profile', payload, {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    setProfile((current) => ({
                        ...current,
                        email: newEmail ?? current.email,
                        phone: newPhone ?? current.phone,
                    }));
                    setEditOpen(false);
                    setSuccessType('profile');
                },
            });
        };

        if (pendingPhoto) {
            router.post(
                '/profile/photo',
                { photo: pendingPhoto },
                {
                    forceFormData: true,
                    preserveScroll: true,
                    preserveState: true,
                    onSuccess: () => {
                        setPendingPhoto(null);
                        setPhotoPreview('');
                        finish();
                    },
                },
            );

            return;
        }

        if (removePhoto) {
            router.delete('/profile/photo', {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    setRemovePhoto(false);
                    finish();
                },
            });

            return;
        }

        finish();
    };

    const profileError = (() => {
        const keys = [
            'name',
            'email',
            'phone',
            'photo',
            'focus',
            'goal',
            'reminder_time',
            'hobby',
            'age',
            'height',
            'weight',
        ] as const;

        for (const key of keys) {
            if (errors[key]) {
                return errors[key];
            }
        }

        return null;
    })();

    const savePreferences = () => {
        if (savingPreferences) {
            return;
        }

        router.patch('/preferences', preferences, {
            preserveScroll: true,
            onStart: () => setSavingPreferences(true),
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
                            joinedLabel={props.account.joinedLabel}
                            stats={props.account.stats}
                            onOpenEdit={() => setEditOpen(true)}
                        />

                        <div className="profile-page__grid">
                            <ProfileDetailsForm
                                profile={profile}
                                onChangeField={updateProfileField}
                                onSubmit={saveProfile}
                                error={profileError}
                            />

                            <ProfileRemindersCard
                                reminders={reminders}
                                onToggleReminder={handleToggleReminder}
                                onApply={saveReminders}
                                disabled={savingReminders}
                                error={errors['reminder_categories'] ?? null}
                            />

                            <ProfilePushCard />

                            <ProfilePreferencesCard
                                values={preferences}
                                timezoneOptions={props.options.timezones}
                                errors={errors}
                                processing={savingPreferences}
                                onChange={updatePreferenceField}
                                onSubmit={savePreferences}
                            />
                        </div>

                        <p className="profile-page__demo-note">
                            Preferensi aplikasi, pengingat, foto profil, dan
                            data profil tersimpan ke akunmu.
                        </p>
                    </div>
                </main>
            </div>

            <SeimbaAiAssistant
                open={assistantOpen}
                onOpenChange={setAssistantOpen}
            />

            <ProfileEditDialog
                open={editOpen}
                currentEmail={profile.email}
                currentPhone={profile.phone}
                initials={initials}
                photoUrl={photoUrl}
                onOpenChange={setEditOpen}
                onPhotoChange={handlePhotoChange}
                onSaveAccount={handleSaveAccount}
                serverError={profileError}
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
