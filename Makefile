BUILDTYPE ?= Release

TEST_OPTIONS=

ifdef PULSE_BUILD_NUMBER
  TEST_OPTIONS= --ascii --verbose
endif

all: bindings

bindings:
	$(MAKE) -C build BUILDTYPE=$(BUILDTYPE)

test: bindings
	node --expose_gc utils/testrun $(TEST_OPTIONS)

website:
	echo TODO

.PHONY: test citest bindings website 

