/* -------------------------------------------------------------------

                   🗲 Storm Software - Cyclone UI

 This code was released as part of the Cyclone UI project. Cyclone UI
 is maintained by Storm Software under the Apache-2.0 license, and is
 free for commercial and private use. For more information, please visit
 our licensing page at https://stormsoftware.com/licenses/projects/cyclone-ui.

 Website:                  https://stormsoftware.com
 Repository:               https://github.com/storm-software/cyclone-ui
 Documentation:            https://docs.stormsoftware.com/projects/cyclone-ui
 Contact:                  https://stormsoftware.com/contact

 SPDX-License-Identifier:  Apache-2.0

 ------------------------------------------------------------------- */

import { describe, expect, it } from "vitest";
import { exampleIntrospection as schema } from "./example";
import {
  getCodeSamples,
  getExample,
  getOperations,
  getSignature,
  printTypeRef
} from "./graphql";

describe("graphql", () => {
  const operations = getOperations(schema);
  const byId = (id: string) => operations.find(item => item.id === id)!;

  it("lists root fields by kind", () => {
    expect(operations.map(item => item.id)).toEqual([
      "query-customer",
      "query-orders",
      "query-search",
      "query-node",
      "mutation-createOrder",
      "mutation-legacyCreateOrder",
      "subscription-orderUpdated"
    ]);
  });

  it("prints type references and signatures", () => {
    expect(printTypeRef(byId("query-orders").field.type)).toBe("[Order!]!");
    expect(getSignature(byId("query-orders").field)).toBe(
      "orders(status: OrderStatus, first: Int = 10): [Order!]!"
    );
  });

  it("builds an example with required variables and a matching response", () => {
    const example = getExample(schema, byId("query-customer"), 1);

    expect(example.query).toBe(
      [
        "query Customer($id: ID!) {",
        "  customer(id: $id) {",
        "    id",
        "    name",
        "    contact {",
        "      email",
        "      phone",
        "    }",
        "    orders {",
        "      id",
        "      status",
        "      total",
        "      createdAt",
        "    }",
        "  }",
        "}"
      ].join("\n")
    );
    expect(example.variables).toEqual({ id: "1" });
    // the deprecated `email` is skipped, objects stop one level down
    expect(example.response).toEqual({
      data: {
        customer: {
          id: "1",
          name: "string",
          contact: { email: "string", phone: "string" },
          orders: [
            { id: "1", status: "PENDING", total: 0, createdAt: "string" }
          ]
        }
      }
    });
  });

  it("selects union members with inline fragments", () => {
    const example = getExample(schema, byId("query-search"));

    expect(example.query).toContain("__typename");
    expect(example.query).toContain("... on Order {");
    expect(example.response).toEqual({
      data: {
        search: [
          {
            __typename: "Customer",
            id: "1",
            name: "string"
          }
        ]
      }
    });
  });

  it("samples required input fields only", () => {
    const example = getExample(schema, byId("mutation-createOrder"));

    expect(example.variables).toEqual({
      input: { customerId: "1", items: [{ sku: "string" }] }
    });
  });

  it("adds cURL and JavaScript samples for an endpoint", () => {
    const example = getExample(schema, byId("query-orders"));

    expect(getCodeSamples(example).map(item => item.id)).toEqual(["graphql"]);
    expect(
      getCodeSamples(example, "https://x.dev/graphql").map(item => item.id)
    ).toEqual(["graphql", "curl", "javascript"]);
  });
});
