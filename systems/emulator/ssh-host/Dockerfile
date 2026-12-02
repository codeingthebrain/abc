FROM debian:bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends openssh-server \
    && rm -rf /var/lib/apt/lists/*

RUN useradd --create-home --shell /bin/bash admin \
    && echo 'admin:admin123' | chpasswd \
    && printf '%s\n' \
        'PasswordAuthentication yes' \
        'PermitRootLogin no' \
        > /etc/ssh/sshd_config.d/00-lab.conf \
    && mkdir -p /run/sshd \
    && ssh-keygen -A

EXPOSE 22

CMD ["/usr/sbin/sshd", "-D", "-e"]
