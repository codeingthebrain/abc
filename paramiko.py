# Stub implementation of the 'paramiko' library for offline environments.
# This file provides just enough of the public API used by the IDS scripts
# (gt-ssh.py, gt-c2.py, gt-lateral.py) to allow them to be imported without
# raising ModuleNotFoundError. The real functionality (SSH connections) is not
# required for generating ground‑truth logs; attempts to use the stub will raise
# a clear NotImplementedError.

class AutoAddPolicy:
    """Placeholder for paramiko.AutoAddPolicy()."""
    pass

class SSHClient:
    """Very small stub of paramiko.SSHClient.
    Only the methods referenced in the IDS scripts are provided.
    """
    def __init__(self):
        self._policy = None

    def set_missing_host_key_policy(self, policy):
        # Store the policy (no effect in the stub)
        self._policy = policy

    def connect(self, *args, **kwargs):
        # The real connection cannot be performed without the actual library.
        # Raise an informative error so developers know a stub is in use.
        raise NotImplementedError(
            "Paramiko stub: SSH connections are not available in the offline environment."
        )

    def close(self):
        # No resources to release in the stub.
        pass

# Transport class is used only for monkey‑patching preferred algorithms.
class Transport:
    _preferred_keys = ()
    _preferred_pubkeys = ()
    _preferred_kex = ()
    _preferred_ciphers = ()

# Exception hierarchy used by the scripts.
class AuthenticationException(Exception):
    pass

class SSHException(Exception):
    pass

class IncompatiblePeer(Exception):
    pass

# Provide a submodule namespace for paramiko.ssh_exception
class ssh_exception:
    IncompatiblePeer = IncompatiblePeer

__all__ = [
    "AutoAddPolicy",
    "SSHClient",
    "Transport",
    "AuthenticationException",
    "SSHException",
    "ssh_exception",
]
