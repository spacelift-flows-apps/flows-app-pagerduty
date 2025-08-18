The generator uses the PagerDuty OpenAPI spec to generate the Flow app blocks.

It's generation is guided by the config.yaml file, which defines which blocks we want to include, along with optional customizations.

Some fields in the API are required enums with one allowed value. E.g. there is a "type" field in the "Create Incident" block whose value has to be "incident". The generator should not expose this as a block config field, and instead always fill it out with the correct value.

Moreover, some parameters may be path parameters. The generator should make those block config fields.

All block config fields should be **input** config fields.

All generated blocks should go into the `blocks/generated` directory of the project. There might be other blocks in the `blocks` directory, written by hand.
