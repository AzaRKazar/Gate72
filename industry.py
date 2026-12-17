"""Industry of a company that companies.csv does not cover, read from its name. Blank when the name does not say."""
import re

_NAME = [
    ("Government and nonprofits", r"^(city|county|state|town) (of|and)\b|\bfoundation$|\bchurch\b"),
    ("Education and research", r"\b(university|college|school|academy|national laborator(y|ies))\b"),
    ("Robotics and self-driving", r"robotics?\b"),
    ("Healthcare and biotech", r"health|medical|therapeutic|pharma|biotech|bioscience|clinic|genomic|hospital|surgical|\bdental|diagnostic"),
    ("Defense and aerospace", r"defen[cs]e|aerospace|aviation|aircraft|satellite"),
    ("Chips and hardware", r"semiconductor|photonic|microelectronic"),
    ("Finance and crypto", r"\bbank\b|\bcapital$|\bcapital management|securities|\btrading$|insurance|\bfinancial|investments?$|asset management|credit union"),
    ("Cybersecurity", r"cyber ?sec"),
    ("Energy", r"\benergy\b|\bsolar\b|nuclear"),
    ("Games", r"\bgames\b"),
    ("Logistics and transport", r"logistics|freight|trucking"),
    ("Construction and real estate", r"construction|real estate|realty"),
    ("Manufacturing and industrial", r"manufactur|\bmotors\b|automotive"),
    ("IT services and consulting", r"consulting"),
]
NAME = [(k, re.compile(rx, re.I)) for k, rx in _NAME]


def from_name(company):
    return next((k for k, rx in NAME if rx.search(company)), "")
