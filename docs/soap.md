---
title: Call TIA with SOAP
description: WSDL, request, response, binary data and errors of the TIA web services
---

# Call TIA with SOAP

All <!--n:soap-->502<!--/n--> methods have a SOAP web service with the operation `callSOAP`. Use it if your client already works with SOAP, or for methods with binary data, which [Flow](flow.md#data-types) and [REST](rest.md#data-types) cannot call. For everything else, [REST](rest.md) is easier.

You need a session ID or an access token, as for the [SOAP API of Salesforce](https://developer.salesforce.com/docs/platform/api/guide/sforce-api-quickstart-intro.html), and the user needs [access to the Apex class](security.md#who-needs-access).

## WSDL

Each method has its own WSDL. In Setup, open **Apex Classes**, select the class, for example `SystemStringSplitbfba4`, and select **Generate WSDL**. If you are logged in to Salesforce, you can also open the address directly:

```text
https://MyDomainName.my.salesforce.com/services/wsdl/class/I1/SystemStringSplitbfba4
```

The names of the classes are in the [TIA reference](tia-reference-guide.md).

## Request and response

```http
POST /services/Soap/class/I1/SystemStringSplitbfba4 HTTP/1.1
Host: MyDomainName.my.salesforce.com
Content-Type: text/xml; charset=UTF-8
SOAPAction: ""

<?xml version="1.0" encoding="UTF-8"?>
<Envelope xmlns="http://schemas.xmlsoap.org/soap/envelope/">
    <Header>
        <SessionHeader xmlns="http://soap.sforce.com/schemas/class/I1/SystemStringSplitbfba4">
            <sessionId><!-- session ID or access token --></sessionId>
        </SessionHeader>
    </Header>
    <Body>
        <callSOAP xmlns="http://soap.sforce.com/schemas/class/I1/SystemStringSplitbfba4">
            <inputs>
                <variableToApplyMethodOn>red, green; blue</variableToApplyMethodOn>
                <regExp>\s*[;,]\s*</regExp>
            </inputs>
            <inputs>
                <variableToApplyMethodOn>one</variableToApplyMethodOn>
                <regExp>,</regExp>
            </inputs>
        </callSOAP>
    </Body>
</Envelope>
```

The body of the response has one `result` for each `inputs`, in the same order:

```xml
<callSOAPResponse>
    <result>
        <result>red</result>
        <result>green</result>
        <result>blue</result>
        <variableMethodAppliedOn>red, green; blue</variableMethodAppliedOn>
    </result>
    <result>
        <result>one</result>
        <variableMethodAppliedOn>one</variableMethodAppliedOn>
    </result>
</callSOAPResponse>
```

The inputs have the same names as with REST. The name of the class is part of the address and of the namespace.

## Binary data

Values of the Apex type Blob are Base64 text. These inputs for the class `SystemCryptoGenerateDigeste7428` calculate the SHA-256 hash of `Hello` with `System.Crypto.generateDigest`:

```xml
<inputs>
    <algorithmName>SHA-256</algorithmName>
    <input>SGVsbG8=</input>
</inputs>
```

The result is `GF+NsyJx/iX1Yab8k4suJkMG7DBO2lGAB9F2SCY4GWk=`.

!!! warning "Keys leave your system"

    For methods such as `System.Crypto.encrypt`, the request contains the key. Encrypt data in the system that has the key instead of sending both to Salesforce.

## Errors

If the method fails for one input, the whole request fails with the status 500 and one message:

```xml
<soapenv:Fault>
    <faultcode>soapenv:Client</faultcode>
    <faultstring>… error. Message: Argument cannot be null. …</faultstring>
</soapenv:Fault>
```

The message does not say which input was wrong.
