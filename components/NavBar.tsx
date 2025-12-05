"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu,
  X,
  Home,
  Info,
  UtensilsCrossed,
  PhoneCall,
  BookOpen,
  LogIn,
  UserPlus,
  User,
  LogOut,
  ClipboardList,
  LayoutDashboard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useLocale } from "@/lib/locale-context";

type Role = "KITCHEN" | "FB" | "MARKETING" | "ADMIN" | "CUSTOMER" | "FINANCE" | "STOCK_MANAGER";

interface NavLinkProps {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}

const navLinks = [
  { href: "/", icon: Home, labelEn: "Home", labelAm: "ዋና ገፅ" },
  { href: "/about", icon: Info, labelEn: "About Us", labelAm: "ስለ እኛ" },
  { href: "/menu", icon: UtensilsCrossed, labelEn: "Menu", labelAm: "ምናሌ" },
  { href: "/blogs", icon: BookOpen, labelEn: "Blogs", labelAm: "ብሎጎች" },
  { href: "/contact", icon: PhoneCall, labelEn: "Contact Us", labelAm: "አግኙን" },
];

export function NavBar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const { locale, setLocale } = useLocale();

  const NavLink = ({ href, icon: Icon, children }: NavLinkProps) => {
    const isActive = pathname === href || (href === "/" && pathname === "/home");
    return (
      <Link
        href={href}
        prefetch={true}
        className={`relative flex items-center text-base font-semibold transition-all duration-300 px-3 py-2 rounded-lg group ${
          isActive
            ? "text-white bg-[#662b9e]/30 shadow-lg"
            : "text-white/80 hover:text-white hover:bg-[#662b9e]/20"
        }`}
      >
        <Icon
          className={`w-5 h-5 mr-2 transition-transform duration-300 group-hover:scale-110 ${
            isActive ? "text-white" : "text-white/70"
          }`}
        />
        <span className="md:inline relative z-10">{children}</span>
        {isActive && (
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-[#662b9e]/40 to-[#932b9e]/40 rounded-lg -z-0"
            layoutId="activeBackground"
            initial={false}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
          />
        )}
        <motion.div
          className="absolute bottom-0 left-1/2 w-0 h-0.5 bg-white rounded-full group-hover:w-full group-hover:left-0 transition-all duration-300"
          initial={false}
        />
      </Link>
    );
  };

  const handleLogout = async () => {
    await signOut({ redirect: false });
    router.push("/");
  };

  const getDashboardLink = (role: Role) => {
    const dashboardRoutes: Record<Role, string> = {
      KITCHEN: "/dashboard",
      FB: "/dashboard",
      MARKETING: "/dashboard",
      ADMIN: "/dashboard",
      CUSTOMER: "/dashboard",
      FINANCE: "/dashboard",
      STOCK_MANAGER: "/dashboard",
    };
    return dashboardRoutes[role] || "/";
  };

  const renderUserMenu = () => {
    if (status === "loading") return null;

    if (session?.user) {
      const userRole = session.user.role as Role;
      const isCustomer = userRole === "CUSTOMER";

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <User className="w-5 h-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {isCustomer && (
              <>
                <DropdownMenuItem>
                  <Link href="/profile" className="flex items-center w-full">
                    <User className="w-4 h-4 mr-2" />
                    Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Link href="/orders" className="flex items-center w-full">
                    <ClipboardList className="w-4 h-4 mr-2" />
                    Order History
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            {!isCustomer && (
              <DropdownMenuItem>
                <Link href={getDashboardLink(userRole)} className="flex items-center w-full">
                  <LayoutDashboard className="w-4 h-4 mr-2" />
                  Go to {userRole} Dashboard
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    }

    return (
      <>
        <Link href="/login">
          <Button
            variant="ghost"
            size="sm"
            className="hidden md:inline-flex mr-2 text-white hover:bg-white/20 hover:text-white border border-white/20"
          >
            <LogIn className="w-4 h-4 mr-2" />
            Login
          </Button>
        </Link>
        <Link href="/register">
          <Button
            variant="default"
            size="sm"
            className="hidden md:inline-flex bg-gradient-to-r from-[#662b9e] to-[#932b9e] hover:from-[#7a2a8a] hover:to-[#a03aa8] text-white shadow-lg hover:shadow-xl transition-all duration-300"
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Register
          </Button>
        </Link>
      </>
    );
  };

  const navLabel = (link: (typeof navLinks)[number]) =>
    locale === "am" ? link.labelAm ?? link.labelEn : link.labelEn;

  return (
    <header className="sticky top-0 z-50 bg-gradient-to-r from-[#1a3a5a] via-[#0f2a47] to-[#1a3a5a] shadow-2xl backdrop-blur-md border-b border-white/10">
      <div className="px-4 mx-auto max-w-7xl sm:px-6 lg:px-8">
        <nav className="flex items-center justify-between h-16 md:h-20">
          <motion.div
            className="flex items-center"
            whileHover={{ scale: 1.05 }}
            transition={{ duration: 0.2 }}
          >
            <Link href="/" className="flex items-center group">
              <div className="relative">
                <Image
                  src="/man_logo.png"
                  alt="Manyazewal Logo"
                  width={80}
                  height={80}
                  className="w-auto h-10 md:h-12 transition-transform duration-300 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-white/20 rounded-full blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </div>
            </Link>
          </motion.div>

          <div className="hidden md:flex md:items-center md:justify-center md:gap-8">
            {navLinks.map((link) => (
              <NavLink key={link.href} href={link.href} icon={link.icon}>
                {navLabel(link)}
              </NavLink>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {/* Language selector (desktop) */}
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value as "en" | "am")}
              className="hidden md:inline-block rounded-md bg-black/30 text-white text-xs px-2 py-1 border border-white/20"
            >
              <option value="en">EN</option>
              <option value="am">አማ</option>
            </select>

            {/* User menu (if needed later) */}
            {renderUserMenu()}

            <div className="md:hidden">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                aria-label="Toggle menu"
                className="text-white hover:bg-white/20 hover:text-white"
              >
                <AnimatePresence initial={false} mode="wait">
                  <motion.div
                    key={isMenuOpen ? "close" : "open"}
                    initial={{ opacity: 0, rotate: -90 }}
                    animate={{ opacity: 1, rotate: 0 }}
                    exit={{ opacity: 0, rotate: 90 }}
                    transition={{ duration: 0.2 }}
                  >
                    {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                  </motion.div>
                </AnimatePresence>
              </Button>
            </div>
          </div>
        </nav>
      </div>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="md:hidden bg-gradient-to-b from-[#1a3a5a] to-[#0f2a47] border-t border-white/10 backdrop-blur-md"
          >
            <div className="px-4 py-4 space-y-4">
              {navLinks.map((link) => (
                <NavLink key={link.href} href={link.href} icon={link.icon}>
                  {navLabel(link)}
                </NavLink>
              ))}

              {/* Language selector (mobile) */}
              <div className="pt-2">
                <label className="block text-xs text-white/70 mb-1">
                  {locale === "am" ? "ቋንቋ" : "Language"}
                </label>
                <select
                  value={locale}
                  onChange={(e) => setLocale(e.target.value as "en" | "am")}
                  className="w-full rounded-md bg-black/30 text-white text-sm px-2 py-1 border border-white/20"
                >
                  <option value="en">English</option>
                  <option value="am">አማርኛ</option>
                </select>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
