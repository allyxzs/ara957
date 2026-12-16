.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara957 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara957 demo

grafico:
	./bin/ara957 grafico assets/grafico.svg

serve:
	./bin/ara957 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara957 grafico /tmp/ara957-grafico-check.svg
	diff assets/grafico.svg /tmp/ara957-grafico-check.svg
	./bin/ara957 demo > /dev/null
	./bin/ara957 planejar exemplo/missao.json > /dev/null

clean:
	rm -rf node_modules dist
