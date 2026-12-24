BUILDTYPE ?= Release

all: bindings

bindings:
	$(MAKE) -C build BUILDTYPE=$(BUILDTYPE)

test: bindings
	node --expose-gc --test --test-concurrency=1 tests/test_*.js

website:
	echo TODO

.PHONY: test citest bindings website 

