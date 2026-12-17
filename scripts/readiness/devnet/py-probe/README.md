# py-probe

Decodes devnet transactions with PyCardano: `Transaction.from_cbor`, the transaction ID and a byte-exact re-encode.

    <venv>/bin/python -I probe.py < labeled

Run it with a virtual environment that has the PyCardano version under test installed. PyCardano has no block codec,
so only transactions are probed. See step 11 in `../README.md`.
