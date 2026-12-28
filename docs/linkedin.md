Week 1 of 12 building cybersecurity projects | PhishLens

A support ticket had a passing DKIM result. Would you reply?

In my synthetic example, the sender used example.org, but the reply would go to example.net. That could be a legitimate help desk setup. It gave me a concrete question to investigate.

I built PhishLens to inspect .eml files locally with Python and JavaScript. The sample scored 70/100. You can trace every point to the reply address, reported SPF and DMARC failures, or an HTTP link.

The most useful lesson was deciding what the tool can actually prove. Reading an Authentication-Results header is different from verifying who added it. PhishLens shows those claims and leaves the final call to the analyst.

The 24-second walkthrough below uses synthetic data. Which signal would you verify first?

#Cybersecurity #BlueTeam #EmailSecurity #Python
