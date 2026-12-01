"""Local wordlist and keyboard patterns for password weakness analysis."""

# Curated common passwords, breached patterns, and dictionary words.
# Stored locally so password analysis never needs external lookups.
COMMON_PASSWORDS: frozenset[str] = frozenset({
    "password", "password1", "password123", "passw0rd", "p@ssword", "p@ssw0rd",
    "123456", "1234567", "12345678", "123456789", "1234567890", "0123456789",
    "qwerty", "qwertyuiop", "qwerty123", "asdfgh", "asdfghjkl", "zxcvbn", "zxcvbnm",
    "letmein", "welcome", "admin", "administrator", "root", "login", "pass123",
    "monkey", "dragon", "master", "sunshine", "princess", "football", "baseball",
    "shadow", "michael", "jessica", "ashley", "charlie", "andrew", "jordan",
    "thomas", "hunter", "mustang", "superman", "batman", "trustno1", "starwars",
    "pokemon", "harley", "killer", "soccer", "hockey", "ranger", "purple", "orange",
    "iloveyou", "freedom", "secret", "whatever", "nothing", "cheese", "coffee",
    "cookie", "summer", "winter", "spring", "autumn", "lovely", "flower", "silver",
    "golden", "access", "security", "system", "server", "network", "quantum",
    "quantumpass", "cyber", "hacker", "crypto", "bitcoin", "matrix", "phantom",
    "ninja", "wizard", "phoenix", "thunder", "storm", "falcon", "eagle", "tiger",
    "panther", "warrior", "knight", "empire", "galaxy", "rocket", "planet", "cosmos",
    "nebula", "pulsar", "photon", "qubit", "change", "changeme", "default", "guest",
    "test", "test123", "testing", "demo", "sample", "user", "user123", "abc123",
    "abcd1234", "1q2w3e4r", "1qaz2wsx", "qazwsx", "qweasd", "zaq12wsx", "000000",
    "111111", "222222", "333333", "444444", "555555", "666666", "777777", "888888",
    "999999", "654321", "987654321", "112233", "121212", "131313", "123123", "123321",
    "adobe123", "linkedin", "google", "facebook", "twitter", "apple", "amazon",
    "microsoft", "windows", "ubuntu", "linux", "oracle", "github", "docker",
    "computer", "internet", "laptop", "mobile", "iphone", "android", "camera",
    "digital", "science", "energy", "future", "global", "modern", "simple", "strong",
    "secure", "safety", "shield", "locker", "cipher", "keygen", "random", "entropy",
    "hello", "hello123", "world", "india", "london", "paris", "tokyo", "berlin",
    "money", "dollar", "happy", "smile", "dream", "music", "guitar", "piano",
    "movie", "nature", "forest", "mountain", "river", "ocean", "island", "desert",
    "animal", "puppy", "kitten", "dolphin", "wolf", "bear", "lion", "horse",
    "january", "february", "march", "april", "june", "july", "august", "september",
    "october", "november", "december", "monday", "tuesday", "wednesday", "thursday",
    "friday", "saturday", "sunday",
})

# Lowercase base dictionary words for substring weakness checks (len >= 4)
DICTIONARY_WORDS: frozenset[str] = frozenset(
    w for w in COMMON_PASSWORDS if w.isalpha() and len(w) >= 4
) | frozenset({
    "pass", "word", "love", "star", "moon", "fire", "dark", "blue", "cool", "king",
    "queen", "bear", "wolf", "fish", "bird", "tree", "gold", "iron", "code", "data",
    "hack", "lock", "keys", "safe", "zero", "hero", "game", "play", "work", "home",
    "time", "life", "good", "best", "true", "free", "open", "fast", "mind", "soul",
    "name", "user", "acct", "bank", "mail", "info", "help", "site", "page", "link",
    "cloud", "alpha", "bravo", "delta", "omega", "sigma", "prime", "ultra", "super",
    "hyper", "power", "force", "light", "night", "black", "white", "green", "smart",
    "angel", "devil", "ghost", "spark", "flash", "blade", "steel", "stone", "crystal",
    "master", "player", "hunter", "driver", "singer", "writer", "runner", "walker",
})

KEYBOARD_ROWS: tuple[str, ...] = (
    "qwertyuiop",
    "asdfghjkl",
    "zxcvbnm",
    "1234567890",
    "!@#$%^&*()",
)

LEET_MAP: dict[str, str] = {
    "@": "a", "4": "a",
    "8": "b",
    "(": "c",
    "3": "e",
    "6": "g", "9": "g",
    "#": "h",
    "!": "i", "1": "i", "|": "l",
    "0": "o",
    "5": "s", "$": "s",
    "7": "t", "+": "t",
    "2": "z",
}
