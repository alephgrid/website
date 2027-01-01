#!/bin/sh
# Puts Alephgrid @VERSION@ on your own computer: macOS or Linux, for your user only.
#
#   curl -fsSL @SITE@install.sh | sh
#   curl -fsSL @SITE@install.sh | sh -s -- --dry-run     (show every step, change nothing)
#
# What it does:
#   1. Finds out which file this computer needs.
#   2. Downloads that file from the release on GitHub.
#   3. Compares its SHA-256 with the one written below. If they differ, it deletes the file and stops.
#   4. Unpacks it, and runs the program once with --version, to see that it starts on this computer.
#   5. Puts it in ~/.local/share/alephgrid/@VERSION@, and links ~/.local/bin/alephgrid to it.
#
# It uses no sudo, changes none of your shell's files, starts nothing in the background and reports
# nothing to anyone. For a server that runs all the time there is another script: @SITE@docs/self-hosting/
#
# Made from src/install/install.sh of https://github.com/alephgrid/website when the site is built.

version='@VERSION@'
base_url='@BASE_URL@'
# What a release file holds: these plain files and nothing else. removal() names them.
files='alephgrid CHANGELOG.md LICENSE NOTICE README.md THIRD-PARTY-NOTICES.md'

# The SHA-256 of each file, from the release.
sum_for() {
  case "$1" in
@SUMS@
    *) return 1 ;;
  esac
}

usage() {
  cat <<'EOF'
Installs Alephgrid @VERSION@ for your user, on macOS or Linux.

  --dry-run        show every step, change nothing
  --dir DIR        put the program in DIR/@VERSION@ (default: ~/.local/share/alephgrid)
  --archive FILE   use this copy of the release file, and download nothing
  --help           show this text
EOF
}

say() { printf '%s\n' "$*"; }
die() {
  printf 'install.sh: %s\n' "$*" >&2
  exit 1
}
have() { command -v "$1" >/dev/null 2>&1; }

# A path as it can be typed into a shell.
typed() {
  case "$1" in
    *[!A-Za-z0-9_./+-]*) printf "'%s'" "$(printf '%s' "$1" | sed "s/'/'\\\\''/g")" ;;
    *) printf '%s' "$1" ;;
  esac
}

# Sets target, such as aarch64-apple-darwin, or stops.
find_target() {
  os=$(uname -s)
  cpu=$(uname -m)
  # A terminal that runs under Rosetta says x86_64 on a Mac with Apple silicon.
  if [ "$os" = Darwin ] && [ "$cpu" = x86_64 ] && [ "$(sysctl -n hw.optional.arm64 2>/dev/null || true)" = 1 ]; then cpu=arm64; fi
  case "$os" in
    Darwin | Linux) ;;
    MINGW* | MSYS* | CYGWIN* | Windows*) die "this script is for macOS and Linux. For Windows, see @SITE@download/#windows" ;;
    *) die "there is no Alephgrid program for $os. See @SITE@download/" ;;
  esac
  case "$cpu" in
    arm64 | aarch64) cpu=aarch64 ;;
    x86_64 | amd64) cpu=x86_64 ;;
    *) die "there is no Alephgrid program for the processor $cpu, only for x86_64 and arm64." ;;
  esac
  if [ "$os" = Darwin ]; then
    target="$cpu-apple-darwin"
    release=$(sw_vers -productVersion 2>/dev/null || true)
    case "$release" in
      10.16*) ;; # what macOS 11 says to some old programs
      [1-9].* | 10 | 10.*) die "Alephgrid needs macOS 11 or newer. This is macOS $release." ;;
    esac
  else
    target="$cpu-unknown-linux-gnu"
    libc=$(getconf GNU_LIBC_VERSION 2>/dev/null || true)
    old=$(printf '%s\n' "$libc" | awk '$1 == "glibc" { split($2, n, "."); print (n[1] > 2 || (n[1] == 2 && n[2] >= 31)) ? "no" : "yes" }')
    case "$old" in
      no) ;;
      yes) die "Alephgrid needs glibc 2.31 or newer. This computer has $libc. Docker works here: @SITE@install/" ;;
      *) die "Alephgrid needs glibc 2.31 or newer, and this Linux does not seem to use glibc. Docker works here: @SITE@install/" ;;
    esac
  fi
}

sha256_of() {
  if have shasum; then shasum -a 256 <"$1"; else sha256sum <"$1"; fi | cut -d ' ' -f 1
}

download() {
  if have curl; then
    if [ -t 2 ]; then loud=--progress-bar; else loud=-sS; fi
    curl -fL "$loud" --connect-timeout 20 --proto '=https' --proto-redir '=https' --retry 3 -o "$2" "$1" </dev/null
  else
    wget -O "$2" "$1" </dev/null
  fi
}

# True when a folder holds nothing but the names in $2, hidden ones too. With an empty $2: when it is empty.
holds_only() {
  for one in "$1"/* "$1"/.*; do
    case "${one##*/}" in . | ..) continue ;; esac
    if [ ! -e "$one" ] && [ ! -L "$one" ]; then continue; fi # a pattern that matched nothing
    case "${one##*/}" in *' '*) return 1 ;; esac
    case " $2 " in *" ${one##*/} "*) ;; *) return 1 ;; esac
  done
  return 0
}

# True when the unpacked archive is one folder with exactly our files in it, all of them plain files.
is_release() {
  holds_only "$1" "$2" && [ ! -L "$1/$2" ] && holds_only "$1/$2" "$files" || return 1
  for one in $files; do
    if [ ! -f "$1/$2/$one" ] || [ -L "$1/$2/$one" ]; then return 1; fi
  done
}

# The lines that remove a version. They name our files and nothing else, and rmdir leaves a folder that is not
# empty: Alephgrid keeps workbooks in the folder it is started from, and that may be this one.
removal() {
  say "  (cd $(typed "$1") && rm -f $files)"
  say "  rmdir $(typed "$1")"
}

# The first folder on the way to $1 that is not there yet, or nothing.
first_missing() {
  up=$1 top=''
  while [ ! -e "$up" ]; do top=$up up=$(dirname "$up"); done
  printf '%s' "$top"
}

# Takes away the folders from $1 up to $2, which this run made. rmdir stops at the first that is not empty.
unmake() {
  up=$1
  while [ -n "$2" ] && rmdir "$up" 2>/dev/null && [ "$up" != "$2" ]; do up=$(dirname "$up"); done
}

clean_up() {
  if [ -n "$work" ]; then rm -rf "$work"; fi
  if [ -n "$stage" ]; then rm -rf "$stage"; fi
  unmake "$root" "$made_root"
  unmake "$bin" "$made_bin"
}

# After Ctrl+C, or when the terminal is closed. The exit then runs clean_up.
stopped() {
  if [ "$placing" = 0 ]; then why='Stopped. Nothing was installed.'; else why='Stopped before the end. Run the same command again.'; fi
  printf '\n%s\n' "$why" >&2 || :
  exit "$1"
}

main() {
  set -eu
  dry_run=0 archive='' root='' work='' stage='' made_root='' made_bin='' placing=0
  while [ $# -gt 0 ]; do
    case "$1" in
      --dry-run) dry_run=1 ;;
      --dir | --archive)
        if [ $# -lt 2 ] || [ -z "$2" ]; then die "$1 needs a value. Nothing was changed."; fi
        if [ "$1" = --dir ]; then root=$2; else archive=$2; fi
        shift
        ;;
      -h | --help)
        usage
        exit 0
        ;;
      *) die "unknown option $1. See --help. Nothing was changed." ;;
    esac
    shift
  done

  case "${HOME:-}" in /*) ;; *) die "HOME is not set, so there is no home folder to install into." ;; esac
  if [ "$(id -u)" = 0 ] && [ -n "${SUDO_USER:-}${DOAS_USER:-}" ]; then die "run this without sudo or doas. It installs into your own home folder."; fi
  if [ -z "$root" ]; then
    case "${XDG_DATA_HOME:-}" in /*) root="$XDG_DATA_HOME/alephgrid" ;; *) root="$HOME/.local/share/alephgrid" ;; esac
  fi
  case "$root" in /*) ;; *) root="$PWD/$root" ;; esac
  while [ "$root" != / ] && [ "$root" != "${root%/}" ]; do root=${root%/}; done
  folder="$root/$version"
  bin="$HOME/.local/bin"
  link="$bin/alephgrid"

  find_target
  name="alephgrid-$version-$target"
  file="$name.tar.gz"
  expected=$(sum_for "$file") || die "release $version has no file for $target."
  have shasum || have sha256sum || die "needs shasum or sha256sum to check the download. Nothing was downloaded."
  have tar || die "needs tar to unpack the download. Nothing was downloaded."
  if [ -n "$archive" ]; then
    [ -f "$archive" ] || die "there is no file $archive."
  else
    have curl || have wget || die "needs curl or wget to download. Nothing was downloaded."
  fi

  # Another tool, or the server script, may have put its own alephgrid here. Leave that alone.
  before=''
  if [ -L "$link" ]; then before=$(readlink "$link"); fi
  if [ -L "$link" ] || [ -e "$link" ]; then
    case "$before" in
      "$root"/*/*/alephgrid) ours=0 ;;
      "$root"/*/alephgrid) ours=1 ;;
      *) ours=0 ;;
    esac
    if [ "$ours" = 0 ] || [ -d "$link" ]; then
      die "$link is there already${before:+ (it leads to $before)}, and it does not belong to $root. Remove it the way it was installed, then run this again. Nothing was changed."
    fi
  fi
  if [ -L "$folder" ] || { [ -e "$folder" ] && [ ! -f "$folder/alephgrid" ] && ! { [ -d "$folder" ] && holds_only "$folder" ''; }; }; then
    die "$folder is there already, with something else in it. Move it to another place, then run this again. Nothing was changed."
  fi

  if [ "$dry_run" = 1 ]; then
    say "Dry run: nothing is downloaded or changed."
    say
    if [ -n "$archive" ]; then say "Would use       $archive"; else say "Would download  $base_url/$file"; fi
    say "Would check     SHA-256 $expected"
    say "Would unpack    it in a temporary folder"
    say "Would run       alephgrid --version, once, to see that it starts"
    say "Would put       the program in $folder"
    say "Would link      $link to it"
    exit 0
  fi

  if [ -f "$folder/alephgrid" ]; then say "Alephgrid $version is already installed here. Installing it again."; fi

  trap clean_up EXIT
  trap 'stopped 129' HUP
  trap 'stopped 130' INT
  trap 'stopped 143' TERM
  work=$(mktemp -d "${TMPDIR:-/tmp}/alephgrid.XXXXXX") || die "could not make a temporary folder."
  if [ -n "$archive" ]; then
    say "Using $archive"
    cp -- "$archive" "$work/$file" || die "could not read $archive. Nothing was installed."
  else
    say "Downloading $base_url/$file"
    download "$base_url/$file" "$work/$file" || die "the download did not work. Nothing was installed."
  fi
  actual=$(sha256_of "$work/$file") || actual=''
  if [ "$actual" != "$expected" ]; then
    die "the SHA-256 of the file is wrong, so it was not used. Nothing was installed.
  expected $expected
  got      ${actual:-nothing}"
  fi
  say "The SHA-256 is right."

  made_root=$(first_missing "$root")
  made_bin=$(first_missing "$bin")
  mkdir -p "$root" "$bin" || die "could not make $root and $bin."
  stage=$(mktemp -d "$root/.new.XXXXXX") || die "could not write to $root."
  tar -xzof "$work/$file" -C "$stage" || die "could not unpack the file. Nothing was installed."
  is_release "$stage" "$name" || die "the file does not hold what a release of Alephgrid holds. Nothing was installed."
  reported=$("$stage/$name/alephgrid" --version </dev/null 2>"$work/why") ||
    die "the program does not start on this computer. Nothing was installed.
$(head -n 5 "$work/why")"
  [ "$reported" = "alephgrid $version" ] || die "the program in the file says that it is \"$reported\", not \"alephgrid $version\". Nothing was installed."

  placing=1
  if [ ! -e "$folder" ]; then
    mv "$stage/$name" "$folder" || die "could not write to $root." # one step: all of it or nothing
  else
    # File by file, so that anything else in the folder stays, and a running Alephgrid is not disturbed.
    for one in "$stage/$name"/*; do mv -f "$one" "$folder/" || die "could not write to $folder."; done
  fi
  ln -s "$folder/alephgrid" "$stage/link"
  mv -f "$stage/link" "$link" || die "could not write $link."

  trap - HUP INT TERM # it is all in place
  say "Alephgrid $version is installed in $folder"
  say
  start=alephgrid
  case ":$PATH:" in
    *":$bin:"*)
      first=$(command -v alephgrid || true)
      if [ "$first" != "$link" ]; then
        start=$(typed "$link")
        say "Another alephgrid comes first on your PATH: ${first:-unknown}"
        say
      fi
      ;;
    *)
      start=$(typed "$link")
      say "To start it by its short name, add this line to the start-up file of your shell"
      say "(~/.zshrc for zsh, ~/.bashrc for bash), and open a new terminal:"
      # shellcheck disable=SC2016
      say '  export PATH="$HOME/.local/bin:$PATH"'
      say
      ;;
  esac
  say "Start it:   $start"
  say "            Your browser opens, normally at http://127.0.0.1:7878. Ctrl+C in the terminal stops it."
  say "            Workbooks are kept in alephgrid-data, in the folder you start it from."
  say "Update it:  run the same install command again. Back up your workbooks first."
  say
  say "To remove it:"
  say "  rm $(typed "$link")"
  removal "$folder"
  if [ -n "$before" ] && [ "$before" != "$folder/alephgrid" ] && [ -f "$before" ]; then
    say
    old=${before%/alephgrid}
    say "Version ${old##*/}, which you had before, is still there. To remove it:"
    removal "$old"
  fi
  say "If rmdir says that a folder is not empty, it was left as it is: your workbooks may be in it."
}

# The last line, and in braces: a download that was cut off runs nothing.
{ main "$@"; }
