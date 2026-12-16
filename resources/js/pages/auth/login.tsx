import { Form, Head } from '@inertiajs/react';
import { LockKeyhole, Mail } from 'lucide-react';
import AuthNotice from '@/components/auth/auth-notice';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
    justRegistered?: boolean;
};

export default function Login({
    status,
    canResetPassword,
    justRegistered,
}: Props) {
    return (
        <>
            <Head title="Masuk" />

            {justRegistered && (
                <AuthNotice
                    title="Registrasi Berhasil"
                    message="Akun berhasil dibuat. Silakan masuk untuk melanjutkan."
                />
            )}

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="seimba-auth__form"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="seimba-auth__fields">
                            <div className="seimba-auth__field">
                                <Label htmlFor="email">Alamat email</Label>
                                <div className="seimba-auth__input-wrap">
                                    <Mail aria-hidden="true" />
                                    <Input
                                        id="email"
                                        type="email"
                                        name="email"
                                        required
                                        autoFocus
                                        tabIndex={1}
                                        autoComplete="email"
                                        placeholder="nama@email.com"
                                        aria-invalid={Boolean(errors.email)}
                                    />
                                </div>
                                <InputError message={errors.email} />
                            </div>

                            <div className="seimba-auth__field">
                                <div className="seimba-auth__label-row">
                                    <Label htmlFor="password">Kata sandi</Label>
                                    {canResetPassword && (
                                        <TextLink
                                            href={request()}
                                            className="seimba-auth__inline-link"
                                            tabIndex={4}
                                        >
                                            Lupa kata sandi?
                                        </TextLink>
                                    )}
                                </div>
                                <div className="seimba-auth__input-wrap">
                                    <LockKeyhole aria-hidden="true" />
                                    <PasswordInput
                                        id="password"
                                        name="password"
                                        required
                                        tabIndex={2}
                                        autoComplete="current-password"
                                        placeholder="Masukkan kata sandi"
                                        aria-invalid={Boolean(errors.password)}
                                    />
                                </div>
                                <InputError message={errors.password} />
                            </div>

                            <div className="seimba-auth__remember">
                                <Checkbox
                                    id="remember"
                                    name="remember"
                                    tabIndex={3}
                                />
                                <Label htmlFor="remember">Ingat saya</Label>
                            </div>

                            <Button
                                type="submit"
                                className="seimba-auth__submit"
                                tabIndex={5}
                                disabled={processing}
                                data-test="login-button"
                            >
                                {processing && <Spinner />}
                                Masuk
                            </Button>
                        </div>

                        <div className="seimba-auth__switch">
                            <span>Belum punya akun?</span>
                            <TextLink href={register()} tabIndex={6}>
                                Daftar sekarang
                            </TextLink>
                        </div>
                    </>
                )}
            </Form>

            {status && (
                <div className="mb-4 text-center text-sm font-medium text-green-600">
                    {status}
                </div>
            )}
        </>
    );
}

Login.layout = {
    title: 'Selamat datang kembali',
    description:
        'Masuk untuk melanjutkan check-in dan melihat progres kebiasaanmu.',
};
