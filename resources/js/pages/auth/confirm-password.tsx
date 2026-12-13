import { Form, Head } from '@inertiajs/react';
import { LockKeyhole } from 'lucide-react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/password/confirm';
import {
    index as confirmOptions,
    store as confirmStore,
} from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyConfirmationController';
import PasskeyVerify from '@/components/passkey-verify';

export default function ConfirmPassword() {
    return (
        <>
            <Head title="Konfirmasi kata sandi" />

            <div className="seimba-auth__passkey">
                <PasskeyVerify
                    routes={{
                        options: confirmOptions(),
                        submit: confirmStore(),
                    }}
                    label="Konfirmasi dengan passkey"
                    loadingLabel="Memverifikasi..."
                    separator="Atau konfirmasi dengan kata sandi"
                />
            </div>

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="seimba-auth__form"
            >
                {({ processing, errors }) => (
                    <div className="seimba-auth__fields">
                        <div className="seimba-auth__field">
                            <Label htmlFor="password">Kata sandi</Label>
                            <div className="seimba-auth__input-wrap">
                                <LockKeyhole aria-hidden="true" />
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    placeholder="Masukkan kata sandi"
                                    autoComplete="current-password"
                                    autoFocus
                                />
                            </div>
                            <InputError message={errors.password} />
                        </div>

                        <Button
                            type="submit"
                            className="seimba-auth__submit"
                            disabled={processing}
                            data-test="confirm-password-button"
                        >
                            {processing && <Spinner />}
                            Konfirmasi kata sandi
                        </Button>
                    </div>
                )}
            </Form>
        </>
    );
}

ConfirmPassword.layout = {
    title: 'Konfirmasi kata sandi',
    description:
        'Untuk melindungi akunmu, konfirmasi kata sandi sebelum melanjutkan.',
};
