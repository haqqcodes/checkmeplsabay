{
  description = "Team 10 Full-Stack Polling System - Nix Submission";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, flake-utils }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs = nixpkgs.legacyPackages.${system};

        pythonEnv = pkgs.python312.withPackages (ps: with ps; [
          django
          daphne
          djangorestframework
          channels
          channels-redis
          redis
          coverage
          faker
          django-cors-headers
          djangorestframework-simplejwt
          psycopg2
          cryptography
          pillow
        ]);

        nodeEnv = pkgs.nodejs_20;

        mkApp = name: script: {
          type = "app";
          program = "${pkgs.writeShellScriptBin name ''
            #!${pkgs.bash}/bin/bash
            set -euo pipefail
            ${script}
          ''}/bin/${name}";
        };
      in {
        apps = {
          init = mkApp "init" ''
            echo "=== Initialising backend ==="
            cd backend
            ${pythonEnv}/bin/python manage.py makemigrations
            ${pythonEnv}/bin/python manage.py migrate
            ${pythonEnv}/bin/python manage.py seed

            echo "=== Initialising frontend ==="
            cd ../frontend
            ${nodeEnv}/bin/npm install 

            echo "=== Initialisation complete ==="
            echo "Run the app with: nix run .#run"
          '';

          run = mkApp "run" ''
            REDIS_PORT=6379

            echo "=== Starting full-stack application ==="

            if ${pkgs.redis}/bin/redis-cli -p "$REDIS_PORT" ping >/dev/null 2>&1; then
              echo "Redis already running on port $REDIS_PORT"
              STARTED_REDIS=0
            else
              echo "Starting Redis on port $REDIS_PORT..."
              ${pkgs.redis}/bin/redis-server \
                --port "$REDIS_PORT" \
                --save "" \
                --appendonly no \
                --daemonize yes
              STARTED_REDIS=1
            fi

            cleanup() {
              echo
              echo "=== Shutting down services ==="
              if [ "''${STARTED_REDIS:-0}" = "1" ]; then
                ${pkgs.redis}/bin/redis-cli -p "$REDIS_PORT" shutdown >/dev/null 2>&1 || true
              fi
            }

            trap cleanup EXIT INT TERM

            echo "Backend:  http://127.0.0.1:8000"
            echo "Frontend: http://127.0.0.1:3000"
            echo "Redis:    127.0.0.1:$REDIS_PORT"
            echo
            echo "Press Ctrl+C to stop."

            (
              cd backend
              ${pythonEnv}/bin/python manage.py runserver 127.0.0.1:8000
            ) &

            BACKEND_PID=$!

            (
              cd frontend
              ${nodeEnv}/bin/npm start
            )

            wait "$BACKEND_PID"
          '';

          tests = mkApp "tests" ''
            REDIS_PORT=6379

            echo "=== Preparing test environment ==="

            if ${pkgs.redis}/bin/redis-cli -p "$REDIS_PORT" ping >/dev/null 2>&1; then
              echo "Redis already running on port $REDIS_PORT"
              STARTED_REDIS=0
            else
              echo "Starting Redis on port $REDIS_PORT..."
              ${pkgs.redis}/bin/redis-server \
                --port "$REDIS_PORT" \
                --save "" \
                --appendonly no \
                --daemonize yes
              STARTED_REDIS=1
            fi

            cleanup() {
              if [ "''${STARTED_REDIS:-0}" = "1" ]; then
                ${pkgs.redis}/bin/redis-cli -p "$REDIS_PORT" shutdown >/dev/null 2>&1 || true
              fi
            }

            trap cleanup EXIT INT TERM

            rm -rf coverage
            mkdir -p coverage

            echo "=== Running backend tests ==="
            cd backend
            ${pythonEnv}/bin/python -m coverage run manage.py test
            ${pythonEnv}/bin/python -m coverage xml -o ../coverage/backend-coverage.xml
            ${pythonEnv}/bin/python -m coverage report -m

            echo "=== Running frontend tests ==="
            cd ../frontend
            CI=true ${nodeEnv}/bin/npm test -- --coverage --watchAll=false

            cp coverage/clover.xml ../coverage/frontend-clover.xml
            cp coverage/lcov.info ../coverage/frontend-lcov.info

            echo "=== Tests complete ==="
            echo "Coverage saved in ./coverage/"
          '';

          unseed = mkApp "unseed" ''
            cd backend
            ${pythonEnv}/bin/python manage.py flush --no-input
            echo "Database wiped."
          '';
        };

        devShells.default = pkgs.mkShell {
          buildInputs = [
            pythonEnv
            nodeEnv
            pkgs.redis
          ];

          shellHook = ''
            echo "-------------------------------------------------"
            echo "   Team 10 Full-Stack Nix Environment Loaded     "
            echo "-------------------------------------------------"
          '';
        };
      }
    );
}