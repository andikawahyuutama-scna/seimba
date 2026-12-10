import { Form, Head, Link } from '@inertiajs/react';
import { ArrowRight, Mail } from 'lucide-react';
import InputError from '@/components/input-error';
import { Spinner } from '@/components/ui/spinner';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function ForgotPassword({ status }: { status?: string }) {
    return (
        <>
            <Head title="Lupa kata sandi" />

            {status && (
                <p className="seimba-auth__status" role="status">
                    {status}
                </p>
            )}

            <Form
                {...email.form()}
                className="seimba-auth__form"
                resetOnSuccess={['email']}
            >
                {({ processing, errors }) => (
                    <>
                        <div className="seimba-auth__fields">
                            <div className="seimba-auth__field">
                                <Label htmlFor="email">
                                    Alamat email terdaftar
                                </Label>
                                <div className="seimba-auth__input-wrap">
                                    <Mail aria-hidden="true" />
                                    <Input
                                        id="email"
                                        type="email"
                                        name="email"
                                        required
                                        autoComplete="email"
                                        autoFocus
                                        placeholder="nama@email.com"
                                        aria-invalid={Boolean(errors.email)}
                                    />
                                </div>
                                <InputError message={errors.email} />
                            </div>

                            <button
                                type="submit"
                                className="seimba-auth__submit"
                                disabled={processing}
                                data-test="email-password-reset-link-button"
                            >
                                {processing ? (
                                    <Spinner />
                                ) : (
                                    <ArrowRight aria-hidden="true" />
                                )}
                                Kirim Tautan Reset
                            </button>
                        </div>
                    </>
                )}
            </Form>

            <div className="seimba-auth__switch mt-2 mb-2 flex flex-col items-center gap-2.5">
                <span>Ingat kata sandi?</span>
                <Link href={login()}>Masuk kembali ke akun</Link>
            </div>
        </>
    );
}

ForgotPassword.layout = {
    title: 'Lupa kata sandi?',
    description:
        'Jangan khawatir. Masukkan alamat email akun SEIMBA Anda dan kami akan mengirimkan tautan untuk mengatur ulang kata sandi.',
};
