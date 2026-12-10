# Changelog

## [Unreleased]

- Adicionado empacotamento Docker multiestágio com nginx não-root.
- Adicionados perfis Docker Compose para desenvolvimento, aplicação, testes,
  Playwright e k6.
- Adicionados smoke tests do container, healthcheck e headers de segurança.

## [0.1.0]

- Primeira versão funcional do Jujutsu Career.

## Versionamento

Versão nova = tag nova = imagem nova. Tags semânticas no formato `v1.2.3`
geram as tags `latest`, `v1.2.3` e o hash curto do commit no GitHub Container
Registry.
