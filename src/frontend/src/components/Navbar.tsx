import { Button } from "@/components/ui/button";
import { Code2, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

const NAV_LINKS = [
  { label: "Home", href: "https://hubcity.net" },
  { label: "Other Tools", href: "https://hubcity.net/businesstools.html" },
  { label: "Crypto Tools", href: "https://hubcity.net/cryptotools.html" },
  { label: "Contact Us", href: "https://hubcity.net/contacthubcity.html" },
];

interface NavbarProps {
  onBeautify: () => void;
  onMinify: () => void;
  onCopy: () => void;
}

export default function Navbar({ onBeautify, onMinify, onCopy }: NavbarProps) {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem("dataclean-theme");
    return saved ? saved === "dark" : true;
  });

  useEffect(() => {
    if (dark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("dataclean-theme", dark ? "dark" : "light");
  }, [dark]);

  return (
    <nav
      className="bg-card border-b border-border sticky top-0 z-50"
      data-ocid="navbar"
    >
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        {/* Logo */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="bg-primary text-primary-foreground p-1.5 rounded-md">
            <Code2 className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold font-display">DataClean</span>
        </div>

        {/* Nav links — hidden on small screens */}
        <div className="hidden md:flex items-center gap-5">
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200"
              data-ocid={`nav.${link.label.toLowerCase().replace(/ /g, "-")}.link`}
            >
              {link.label}
            </a>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDark((d) => !d)}
            aria-label="Toggle dark/light mode"
            data-ocid="navbar.theme_toggle"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Button
            size="sm"
            onClick={onBeautify}
            data-ocid="navbar.beautify_button"
          >
            Beautify
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={onMinify}
            data-ocid="navbar.minify_button"
          >
            Minify
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onCopy}
            data-ocid="navbar.copy_button"
          >
            Copy
          </Button>
        </div>
      </div>
    </nav>
  );
}
