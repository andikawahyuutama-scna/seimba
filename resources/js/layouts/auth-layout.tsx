import { usePage } from '@inertiajs/react';
import '../../css/auth.css';
import AuthBrandedLayout from '@/layouts/auth/auth-branded-layout';
import AuthLayoutTemplate from '@/layouts/auth/auth-simple-layout';

export default function AuthLayout({
    title = '',
    description = '',
    children,
}: {
    title?: string;
    description?: string;
    children: React.ReactNode;
}) {
    const { url } = usePage();
    const isBrandedAuthPage =
        /^\/(login|register|forgot-password|verify-email|user\/confirm-password)(?:[/?]|$)/.test(
            url,
        );
    const isRegister = /^\/register(?:[/?]|$)/.test(url);
    const isForgotPassword = /^\/forgot-password(?:[/?]|$)/.test(url);
    const isConfirmPassword = /^\/user\/confirm-password(?:[/?]|$)/.test(url);

    if (isBrandedAuthPage) {
        return (
            <AuthBrandedLayout
                title={title}
                description={description}
                isRegister={isRegister}
                isForgotPassword={isForgotPassword}
                isConfirmPassword={isConfirmPassword}
            >
                {children}
            </AuthBrandedLayout>
        );
    }

    return (
        <AuthLayoutTemplate title={title} description={description}>
            {children}
        </AuthLayoutTemplate>
    );
}
