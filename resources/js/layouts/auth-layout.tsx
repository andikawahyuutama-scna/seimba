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
    const isLoginOrRegister = /^\/(login|register)(?:[/?]|$)/.test(url);
    const isRegister = /^\/register(?:[/?]|$)/.test(url);

    if (isLoginOrRegister) {
        return (
            <AuthBrandedLayout
                title={title}
                description={description}
                isRegister={isRegister}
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
