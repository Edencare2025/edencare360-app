# Custom domain: app.edencare360.com

The patient app is published with GitHub Pages from the `main` branch of `Edencare2025/edencare360-app`. The Pages address today is [https://edencare2025.github.io/edencare360-app/](https://edencare2025.github.io/edencare360-app/).

The `CNAME` file in this folder contains only:

```
app.edencare360.com
```

GitHub Pages reads that file when it publishes the branch. Merging it to `main` turns the custom domain on for the site. The file does not change DNS by itself.

## Set DNS before merging

`app.edencare360.com` currently resolves to `198.18.128.56`. That address is not a GitHub Pages server. Browsers are also being offered a certificate for `*.github.io`, so the name does not match `app.edencare360.com` and HTTPS fails.

After this change is on `main`, GitHub Pages redirects `https://edencare2025.github.io/edencare360-app/` to `https://app.edencare360.com`. Point DNS at GitHub before merging. If the old address is still in place at merge time, both URLs can show the certificate error until DNS is corrected.

## DNS

At the DNS host for `edencare360.com`:

1. Remove every record on the `app` host that points to `198.18.128.56`. Also remove any other `A` or `AAAA` record on `app`. This subdomain should not keep those records next to the CNAME. Extra address records are a common reason GitHub cannot issue a certificate, which leaves the `*.github.io` name mismatch in place.
2. Add one `CNAME` record:
   - Host / name: `app`
   - Target: `edencare2025.github.io`
   - The repository name is not part of the target. Do not use `edencare2025.github.io/edencare360-app`.
   - Do not point this record at a `*.pages.github.io` hostname. GitHub's docs say the CNAME target is the account's `github.io` host, including for a project site.
3. If the DNS host proxies traffic (Cloudflare's orange-cloud proxy is the usual case), leave the record unproxied until the certificate below is working. A proxy can keep presenting the wrong certificate.
4. Confirm the public DNS answer:

```shell
dig @1.1.1.1 app.edencare360.com +nostats +nocomments +nocmd
```

The answer should be a CNAME to `edencare2025.github.io`, then GitHub's own CNAME, then GitHub Pages addresses. It should not be `198.18.128.56`.

`198.18.128.56` sits in `198.18.0.0/15`, a range reserved for network testing. Some VPN and DNS-filtering tools also substitute an address in that range on the local network. If a public resolver is already correct and a computer in the office still shows `198.18.128.56`, check that computer's DNS or VPN.

If `edencare360.com` publishes CAA records, at least one must allow `letsencrypt.org`. GitHub Pages requests the certificate from Let's Encrypt.

Do not use a wildcard such as `*.edencare360.com` for this. GitHub recommends against wildcard records because they can expose unused names.

## GitHub Pages HTTPS

Pages for this repository publishes the `main` branch, from the repository root. There is no custom Actions workflow, so the `CNAME` file is what Pages uses.

1. Merge into `main` only after the CNAME record above is in place.
2. Open the repository on GitHub, then Settings, then Pages.
3. Confirm the custom domain shows `app.edencare360.com`. Saving that same domain again restarts certificate provisioning if it stalls.
4. Wait for the check mark beside the domain. GitHub says provisioning can take up to 24 hours, and the site can take up to an hour to answer on HTTPS after the domain is configured. It is often sooner.
5. Turn on **Enforce HTTPS** once that option is available. Leave it off until the certificate exists.
6. Open `https://app.edencare360.com` in a private window. The certificate name should be `app.edencare360.com`, not `*.github.io`.

If Pages stays on "Certificate not yet created", choose Remove next to the custom domain, save, enter `app.edencare360.com` again, and save. That restarts provisioning. The `CNAME` file should still contain only `app.edencare360.com`.

The filename must stay all uppercase (`CNAME`). It can list only this one domain.

## Referral links

A personal referral link is built from whatever address the patient has open. After this domain is live, a link looks like `https://app.edencare360.com/?ref=jane`. A link created on the `github.io` address keeps working on that address until the custom domain is the one people open.

## References

- [Managing a custom domain for your GitHub Pages site](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
- [Securing your GitHub Pages site with HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)
- [Troubleshooting custom domains and GitHub Pages](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/troubleshooting-custom-domains-and-github-pages)
