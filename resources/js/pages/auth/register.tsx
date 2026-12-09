import { Form, Head } from '@inertiajs/react';
import { LockKeyhole, Mail, UserRound } from 'lucide-react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { login } from '@/routes';
import { store } from '@/routes/register';

type Props = {
    passwordRules: string;
};

export default function Register({ passwordRules }: Props) {
    return (
        <>
            <Head title="Daftar" />
            <Form
                {...store.form()}
                resetOnSuccess={['password', 'password_confirmation']}
                disableWhileProcessing
                className="seimba-auth__form"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="seimba-auth__fields">
                            <div className="seimba-auth__field">
                                <Label htmlFor="name">Nama lengkap</Label>
                                <div className="seimba-auth__input-wrap">
                                    <UserRound aria-hidden="true" />
                                    <Input
                                        id="name"
                                        type="text"
                                        required
                                        autoFocus
                                        tabIndex={1}
                                        autoComplete="name"
                                        name="name"
                                        placeholder="Contoh: Nadia Kusuma"
                                        aria-invalid={Boolean(errors.name)}
                                    />
                                </div>
                                <InputError message={errors.name} />
                            </div>

                            <div className="seimba-auth__field">
                                <Label htmlFor="email">Alamat email</Label>
                                <div className="seimba-auth__input-wrap">
                                    <Mail aria-hidden="true" />
                                    <Input
                                        id="email"
                                        type="email"
                                        required
                                        tabIndex={2}
                                        autoComplete="email"
                                        name="email"
                                        placeholder="nama@email.com"
                                        aria-invalid={Boolean(errors.email)}
                                    />
                                </div>
                                <InputError message={errors.email} />
                            </div>

                            <div className="seimba-auth__field">
                                <Label htmlFor="password">
                                    Buat kata sandi
                                </Label>
                                <div className="seimba-auth__input-wrap">
                                    <LockKeyhole aria-hidden="true" />
                                    <PasswordInput
                                        id="password"
                                        required
                                        tabIndex={3}
                                        autoComplete="new-password"
                                        name="password"
                                        placeholder="Minimal 8 karakter"
                                        passwordrules={passwordRules}
                                        aria-invalid={Boolean(errors.password)}
                                    />
                                </div>
                                <InputError message={errors.password} />
                            </div>

                            <p className="seimba-auth__hint">
                                Gunakan kombinasi huruf dan angka minimal 8
                                karakter.
                            </p>

                            <div className="seimba-auth__field">
                                <Label htmlFor="password_confirmation">
                                    Konfirmasi kata sandi
                                </Label>
                                <div className="seimba-auth__input-wrap">
                                    <LockKeyhole aria-hidden="true" />
                                    <PasswordInput
                                        id="password_confirmation"
                                        required
                                        tabIndex={4}
                                        autoComplete="new-password"
                                        name="password_confirmation"
                                        placeholder="Ulangi kata sandi"
                                        passwordrules={passwordRules}
                                        aria-invalid={Boolean(
                                            errors.password_confirmation,
                                        )}
                                    />
                                </div>
                                <InputError
                                    message={errors.password_confirmation}
                                />
                            </div>

                            <Button
                                type="submit"
                                className="seimba-auth__submit"
                                tabIndex={5}
                                disabled={processing}
                                data-test="register-user-button"
                            >
                                {processing && <Spinner />}
                                Daftar
                            </Button>
                        </div>

                        <div className="seimba-auth__switch">
                            <span>Sudah punya akun?</span>
                            <TextLink href={login()} tabIndex={6}>
                                Login
                            </TextLink>
                        </div>
                    </>
                )}
            </Form>
        </>
    );
}

Register.layout = {
    title: 'Buat akun SEIMBA',
    description:
        'Mulai catat aktivitas dan dapatkan rekomendasi kegiatan harianmu.',
};
