interface AdBannerProps {
  imgSrc: string;
  linkHref: string;
  alt?: string;
}

export default function AdBanner({
  imgSrc,
  linkHref,
  alt = "Advertisement",
}: AdBannerProps) {
  return (
    <div className="w-full py-3 bg-muted/30 flex justify-center">
      <a
        href={linkHref}
        target="_blank"
        rel="noopener noreferrer"
        className="block"
        style={{ maxWidth: 960 }}
        data-ocid="ad.banner"
      >
        <img
          src={imgSrc}
          alt={alt}
          style={{
            width: 960,
            height: 200,
            maxWidth: "100%",
            display: "block",
          }}
        />
      </a>
    </div>
  );
}
