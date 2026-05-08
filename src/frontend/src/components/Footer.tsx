const NAV_LINKS = [
  { label: "Home", href: "https://hubcity.net" },
  { label: "Other Tools", href: "https://hubcity.net/businesstools.html" },
  { label: "Crypto Tools", href: "https://hubcity.net/cryptotools.html" },
  { label: "Contact Us", href: "https://hubcity.net/contacthubcity.html" },
];

export default function Footer() {
  return (
    <footer
      className="bg-card border-t border-border mt-auto"
      data-ocid="footer"
    >
      <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center justify-center gap-4">
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors duration-200"
              data-ocid={`footer.${link.label.toLowerCase().replace(/ /g, "-")}.link`}
            >
              {link.label}
            </a>
          ))}
        </div>
        <p className="text-xs text-muted-foreground text-center">
          © 2025 TIGOY.com | Hubcity.com. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
