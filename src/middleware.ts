import { withAuth } from "next-auth/middleware";

export default withAuth({
    callbacks: {
        authorized({ req, token }) {
            const { pathname } = req.nextUrl;
            if (pathname.startsWith("/admin")) {
                const adminRoles = ["SUPER_ADMIN", "ADMIN", "ORGANIZATION"];
                const isAuthorized = adminRoles.includes(token?.role as string);
                return isAuthorized;
            }
            return !!token;
        },
    },
});

export const config = { matcher: ["/admin/:path*"] };
