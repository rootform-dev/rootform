# Rootform official container image.
#
# The build context is produced by scripts/build-image.ts from an assembled
# release directory. It never compiles Rootform or checks out producer source.
# The multi-platform base is the only external image input. Flatten its
# filesystem into the single base layer expected by the archive audit.
FROM cgr.dev/chainguard/busybox-static@sha256:6aa4ecdae43ad90eb1f9908aa6d1c76004fa37b67226b26f55b40c89169e60b1 AS busybox
FROM scratch
COPY --from=busybox / /

ARG TARGETARCH
ARG ROOTFORM_CREATED
ARG ROOTFORM_REVISION
ARG ROOTFORM_VERSION

ENV PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

LABEL org.opencontainers.image.created="${ROOTFORM_CREATED}" \
      org.opencontainers.image.description="Rootform turns Terraform and OpenTofu plan or state exports into a deterministic architecture model." \
      org.opencontainers.image.documentation="https://github.com/rootform-dev/rootform/blob/main/docs/integrations/oci-image.md" \
      org.opencontainers.image.licenses="Elastic-2.0" \
      org.opencontainers.image.revision="${ROOTFORM_REVISION}" \
      org.opencontainers.image.source="https://github.com/rootform-dev/rootform" \
      org.opencontainers.image.title="Rootform" \
      org.opencontainers.image.url="https://github.com/rootform-dev/rootform" \
      org.opencontainers.image.vendor="Rootform" \
      org.opencontainers.image.version="${ROOTFORM_VERSION}"

# The base provides the shell, grep, and CA bundle required by CI and
# Rootform's embedded OCI client. The fixed user owns only its persistent home
# and the image-owned workspace; bind mounts retain host-side ownership.
RUN set -eu; \
    test -n "${ROOTFORM_CREATED}"; \
    test -n "${ROOTFORM_REVISION}"; \
    test -n "${ROOTFORM_VERSION}"; \
    case "${TARGETARCH}" in amd64|arm64) ;; *) exit 1 ;; esac; \
    command -v sh >/dev/null; \
    command -v grep >/dev/null; \
    test -s /etc/ssl/cert.pem || test -s /etc/ssl/certs/ca-certificates.crt; \
    rm -f /bin/wget /usr/bin/wget; \
    ! command -v wget >/dev/null 2>&1; \
    mkdir -p /home/rootform/.rootform /usr/local/share/rootform /workspace; \
    chown -R 65532:65532 /home/rootform /workspace; \
    chmod 0700 /home/rootform/.rootform; \
    chmod 0755 /workspace

COPY --chmod=0755 binaries/${TARGETARCH}/rootform /usr/local/bin/rootform
COPY --chmod=0644 share/ROOTFORM-BINARY-LICENSE.txt /usr/local/share/rootform/
COPY --chmod=0644 share/THIRD_PARTY_NOTICES.txt /usr/local/share/rootform/
COPY --chmod=0644 share/rootform_${ROOTFORM_VERSION}_sbom.spdx.json /usr/local/share/rootform/

ENV HOME=/home/rootform \
    ROOTFORM_HOME=/home/rootform/.rootform

WORKDIR /workspace

USER 65532:65532

# No ENTRYPOINT: CI runners can replace the command with their shell script.
CMD ["rootform", "--help"]
