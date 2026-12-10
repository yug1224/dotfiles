# AI エージェントのシェルでは対話用の設定（prezto の rm -i、bat などの alias）を読まない。
# Claude Code はこの .zshrc の関数と alias を取り込むので、壊れた diff 関数などが混ざる。
# cd ごとの mise フックも発火しないため、shims で版を解決する。
if [[ -n "${CLAUDECODE:-}" || -n "${CURSOR_AGENT:-}" ]]; then
  export PATH="$HOME/.local/share/mise/shims:$PATH"
  [[ -f ~/.zshrc.local ]] && source ~/.zshrc.local
  return
fi

# Source Prezto.
if [[ -s "${ZDOTDIR:-$HOME}/.zprezto/init.zsh" ]]; then
  source "${ZDOTDIR:-$HOME}/.zprezto/init.zsh"
fi
# prezto の directory モジュールが noclobber にするため、cmux の統合スクリプトが >> で履歴ファイルを作れない
setopt APPEND_CREATE

# Customize to your needs...

# prezto
autoload -Uz promptinit
promptinit
prompt kylewest

# brew
export PATH="/opt/homebrew/opt/openssl@1.1/bin:$PATH"

if type brew &>/dev/null; then
  FPATH=$(brew --prefix)/share/zsh-completions:$FPATH
  autoload -Uz compinit
  compinit
fi
source /opt/homebrew/share/zsh-autosuggestions/zsh-autosuggestions.zsh

LISTMAX=1000

# if [ -r ~/.zshrc ]; then echo 'export GPG_TTY=$(tty)' >> ~/.zshrc; \
#   else echo 'export GPG_TTY=$(tty)' >> ~/.zprofile; fi
export GPG_TTY=$(tty)

# curl
export PATH="/opt/homebrew/opt/curl/bin:$PATH"

# alias
alias ls='eza'
alias lsa='eza -a'
alias ll='eza -lbF --time-style=full-iso --git'
alias lla='eza -lbFa --time-style=full-iso --git'
alias date='gdate'

alias cat='bat --paging=never'
alias sed='gsed'

alias b='brew'
alias @c='claude-app'
alias @g='grok-build'
alias g='git'
alias h='history 1'
alias lh='lefthook'
alias m='mise'
alias n='npm'
alias y='yarn'
alias gw='gh prw'

alias gsw='(){
  git fetch origin $1 && git switch -fC $1 origin/$1
}'

# Claude Code デスクトップアプリを指定ディレクトリ（既定はカレント）で開く
function claude-app() {
  local dir="${1:-$PWD}"
  if [[ ! -d "$dir" ]]; then
    echo "claude-app: no such directory: $dir" >&2
    return 1
  fi

  local enc
  enc="$(V="${dir:A}" osascript -l JavaScript -e 'ObjC.import("stdlib"); encodeURIComponent($.getenv("V"))')" || return 1
  open "claude://code/new?folder=${enc}"
}

source ~/.zsh_plugins/gibo-completion.zsh
source ~/.zsh_plugins/lefthook-completion.zsh

# MISE
eval "$(mise activate zsh)"
eval "$(mise hook-env 2>/dev/null)"

[ -f ~/.zshrc.local ] && source ~/.zshrc.local
